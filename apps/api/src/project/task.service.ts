import { Injectable, BadRequestException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { BaseCrudService } from "../common/services/base-crud.service";
import { RequestContext } from "../common/context/request-context";
import { NoticeService } from "../sys/notice/notice.service";
import { ProjectActivityService } from "./activity.service";
import { ProjectService } from "./project.service";
import { ProjectStageService } from "./stage.service";
import {
  CreateTaskDto,
  UpdateTaskDto,
  QueryTaskDto,
  QueryMyTaskDto,
  CreateTaskDependencyDto,
} from "./dto/task.dto";

@Injectable()
export class ProjectTaskService extends BaseCrudService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ProjectActivityService,
    private readonly projectService: ProjectService,
    private readonly stageService: ProjectStageService,
    private readonly notice: NoticeService,
  ) {
    super();
  }

  protected get delegate() {
    return this.prisma.projectTask;
  }

  protected readonly notFoundMessage = "任务不存在";

  // 任务列表：支持按项目/阶段/负责人/状态/标题过滤
  async findAll(query: QueryTaskDto) {
    const where: Record<string, unknown> = {};
    if (query.projectId !== undefined) where.projectId = query.projectId;
    if (query.stageId !== undefined) where.stageId = query.stageId;
    if (query.assigneeId !== undefined) where.assigneeId = query.assigneeId;
    if (query.status !== undefined) where.status = query.status;
    if (query.taskType !== undefined) where.taskType = query.taskType;
    if (query.title) where.title = { contains: query.title };

    const result = await this.paginate({
      where,
      page: query.page,
      pageSize: query.pageSize,
      orderBy: [{ sort: "asc" }, { id: "desc" }],
    });
    const items = await this.enrichTasks(result.items);
    return { ...result, items };
  }

  // 我的任务：按当前登录用户的负责任务过滤，支持范围 scope
  async findMyTasks(query: QueryMyTaskDto) {
    const ctx = RequestContext.get();
    const userId = ctx?.userId ?? 0;
    const where: Record<string, unknown> = { assigneeId: userId };

    const now = new Date();
    switch (query.scope) {
      case "pending":
        where.status = 0;
        break;
      case "doing":
        where.status = 1;
        break;
      case "done":
        where.status = 2;
        break;
      case "overdue":
        where.status = { in: [0, 1] };
        where.dueDate = { lt: now };
        break;
      default:
        break;
    }

    const result = await this.paginate({
      where,
      page: query.page,
      pageSize: query.pageSize,
      orderBy: [{ dueDate: "asc" }, { id: "desc" }],
    });
    const items = await this.enrichTasks(result.items);
    return { ...result, items };
  }

  // 我的任务各状态数量统计（个人工作台徽标）
  async myTaskStats() {
    const ctx = RequestContext.get();
    const userId = ctx?.userId ?? 0;
    const now = new Date();
    const [pending, doing, done, overdue] = await Promise.all([
      this.prisma.projectTask.count({ where: { assigneeId: userId, status: 0 } }),
      this.prisma.projectTask.count({ where: { assigneeId: userId, status: 1 } }),
      this.prisma.projectTask.count({ where: { assigneeId: userId, status: 2 } }),
      this.prisma.projectTask.count({ where: { assigneeId: userId, status: { in: [0, 1] }, dueDate: { lt: now } } }),
    ]);
    return { pending, doing, done, overdue };
  }

  async findOne(id: number) {
    const task = await this.findOneOrThrow<Record<string, unknown>>(id);
    const [enriched] = await this.enrichTasks([task]);
    return enriched;
  }

  // 甘特图：返回某项目下完整任务树（含负责人姓名），按 sort 排序，供前端按 planStart~dueDate 渲染
  async gantt(projectId: number) {
    await this.ensureProject(projectId);
    const rows = await this.prisma.projectTask.findMany({
      where: { projectId },
      orderBy: [{ sort: "asc" }, { id: "asc" }],
    });
    const enriched = (await this.enrichTasks(
      rows as Array<Record<string, unknown>>,
    )) as Array<Record<string, unknown>>;

    const map = new Map<number, Record<string, unknown> & { children: unknown[] }>();
    enriched.forEach((t) => map.set(t.id as number, { ...t, children: [] }));

    const roots: Array<Record<string, unknown>> = [];
    map.forEach((node) => {
      const parentId = node.parentId as number | null;
      if (parentId != null && map.has(parentId)) {
        (map.get(parentId)!.children as unknown[]).push(node);
      } else {
        roots.push(node);
      }
    });

    const deps = await this.prisma.projectTaskDependency.findMany({
      where: { projectId },
      orderBy: { id: "asc" },
    });
    return { tasks: roots, deps };
  }

  // 任务依赖列表（甘特图依赖连线）
  async listDeps(projectId: number) {
    await this.ensureProject(projectId);
    return this.prisma.projectTaskDependency.findMany({
      where: { projectId },
      orderBy: { id: "asc" },
    });
  }

  // 新增任务依赖：校验同项目、非自环、无重复、无成环
  async addDep(dto: CreateTaskDependencyDto) {
    await this.ensureProject(dto.projectId);
    if (dto.fromTaskId === dto.toTaskId) {
      throw new BadRequestException("前置任务与后置任务不能相同");
    }
    const [from, to] = await Promise.all([
      this.prisma.projectTask.findUnique({ where: { id: dto.fromTaskId } }),
      this.prisma.projectTask.findUnique({ where: { id: dto.toTaskId } }),
    ]);
    if (!from || from.projectId !== dto.projectId || !to || to.projectId !== dto.projectId) {
      throw new BadRequestException("任务不存在或不属于该项目");
    }

    const existing = await this.prisma.projectTaskDependency.findMany({
      where: { projectId: dto.projectId },
      select: { fromTaskId: true, toTaskId: true },
    });
    if (existing.some((d) => d.fromTaskId === dto.fromTaskId && d.toTaskId === dto.toTaskId)) {
      throw new BadRequestException("该依赖关系已存在");
    }
    // 成环检测：若已能从 toTask 到达 fromTask，则新增 from->to 会成环
    if (this.wouldCreateCycle(existing, dto.fromTaskId, dto.toTaskId)) {
      throw new BadRequestException("不能创建循环依赖");
    }

    const dep = await this.prisma.projectTaskDependency.create({
      data: {
        projectId: dto.projectId,
        fromTaskId: dto.fromTaskId,
        toTaskId: dto.toTaskId,
        type: dto.type ?? 1,
      },
    });
    await this.activity.record({
      projectId: dto.projectId,
      action: "task.dependency.add",
      targetType: "taskDependency",
      targetId: dep.id,
      detail: { from: from.title, to: to.title },
    });
    return dep;
  }

  // 删除任务依赖
  async removeDep(id: number) {
    const dep = await this.findDepOrThrow(id);
    await this.prisma.projectTaskDependency.delete({ where: { id } });
    await this.activity.record({
      projectId: dep.projectId,
      action: "task.dependency.remove",
      targetType: "taskDependency",
      targetId: id,
    });
    return { id };
  }

  private async findDepOrThrow(id: number) {
    const dep = await this.prisma.projectTaskDependency.findUnique({ where: { id } });
    if (!dep) throw new BadRequestException("依赖关系不存在");
    return dep;
  }

  // 在现有有向边集合上，判断新增 from->to 是否会成环（即 to 是否已可达 from）
  private wouldCreateCycle(
    edges: Array<{ fromTaskId: number; toTaskId: number }>,
    fromTaskId: number,
    toTaskId: number,
  ): boolean {
    const adj = new Map<number, number[]>();
    for (const e of edges) {
      if (!adj.has(e.fromTaskId)) adj.set(e.fromTaskId, []);
      adj.get(e.fromTaskId)!.push(e.toTaskId);
    }
    const visited = new Set<number>();
    const stack = [toTaskId];
    while (stack.length) {
      const cur = stack.pop()!;
      if (cur === fromTaskId) return true;
      if (visited.has(cur)) continue;
      visited.add(cur);
      for (const next of adj.get(cur) ?? []) stack.push(next);
    }
    return false;
  }

  // 创建任务：写入后重算阶段/项目进度，并通知负责人
  async create(dto: CreateTaskDto) {
    await this.ensureProject(dto.projectId);
    if (dto.stageId) await this.ensureStage(dto.stageId, dto.projectId);
    if (dto.parentId) await this.ensureParent(dto.parentId, dto.projectId);

    const task = await this.prisma.projectTask.create({
      data: {
        projectId: dto.projectId,
        stageId: dto.stageId ?? null,
        parentId: dto.parentId ?? null,
        taskType: dto.taskType ?? 2,
        title: dto.title,
        description: dto.description ?? null,
        assigneeId: dto.assigneeId ?? null,
        priority: dto.priority ?? 2,
        status: dto.status ?? 0,
        progress: dto.progress ?? 0,
        planStart: dto.planStart ? new Date(dto.planStart) : null,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : null,
        sort: dto.sort ?? 0,
        remark: dto.remark ?? null,
      },
    });

    await this.afterTaskMutation(task.projectId, task.stageId);
    await this.activity.record({
      projectId: task.projectId,
      action: "task.create",
      targetType: "task",
      targetId: task.id,
      detail: { title: task.title },
    });

    if (dto.assigneeId) {
      await this.notifyAssignee(dto.assigneeId, "任务分配提醒", `您被分配了新任务「${task.title}」`);
    }

    return task;
  }

  // 更新任务：可能变更阶段/负责人/状态，统一重算进度并在换人时通知
  async update(id: number, dto: UpdateTaskDto) {
    const old = await this.findOneOrThrow<{ projectId: number; stageId: number | null; assigneeId: number | null; title: string }>(id);
    if (dto.stageId) await this.ensureStage(dto.stageId, old.projectId);
    if (dto.parentId !== undefined && dto.parentId !== null) {
      if (dto.parentId === id) throw new BadRequestException("上级任务不能是自身");
      await this.ensureParent(dto.parentId, old.projectId);
    }

    const task = await this.prisma.projectTask.update({
      where: { id },
      data: {
        stageId: dto.stageId,
        parentId: dto.parentId,
        taskType: dto.taskType,
        title: dto.title,
        description: dto.description,
        assigneeId: dto.assigneeId,
        priority: dto.priority,
        status: dto.status,
        progress: dto.progress,
        planStart: dto.planStart ? new Date(dto.planStart) : undefined,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
        sort: dto.sort,
        remark: dto.remark,
        finishedAt: dto.status === 2 ? new Date() : undefined,
      },
    });

    await this.afterTaskMutation(old.projectId, task.stageId);
    if (old.stageId && old.stageId !== task.stageId) {
      await this.stageService.recalcProgress(old.stageId);
    }
    await this.activity.record({
      projectId: old.projectId,
      action: "task.update",
      targetType: "task",
      targetId: id,
    });

    if (dto.assigneeId && dto.assigneeId !== old.assigneeId) {
      await this.notifyAssignee(dto.assigneeId, "任务分配提醒", `您被分配了任务「${task.title}」`);
    }

    return task;
  }

  // 任务状态流转：0待处理 1进行中 2已完成 3已关闭；完成时进度置 100 并写完成时间
  async changeStatus(id: number, status: number) {
    const old = await this.findOneOrThrow<{ projectId: number; stageId: number | null; status: number; title: string; assigneeId: number | null }>(id);

    const task = await this.prisma.projectTask.update({
      where: { id },
      data: {
        status,
        progress: status === 2 ? 100 : undefined,
        finishedAt: status === 2 ? new Date() : null,
      },
    });

    await this.afterTaskMutation(old.projectId, task.stageId);
    await this.activity.record({
      projectId: old.projectId,
      action: "task.statusChange",
      targetType: "task",
      targetId: id,
      detail: { from: old.status, to: status, title: old.title },
    });

    if (old.assigneeId) {
      await this.notifyAssignee(old.assigneeId, "任务状态变更提醒", `任务「${old.title}」状态已更新`);
    }

    return task;
  }

  async remove(id: number) {
    const task = await this.findOneOrThrow<{ projectId: number; stageId: number | null }>(id);
    await this.prisma.projectTask.delete({ where: { id } });
    await this.afterTaskMutation(task.projectId, task.stageId);
    await this.activity.record({
      projectId: task.projectId,
      action: "task.remove",
      targetType: "task",
      targetId: id,
    });
    return { id };
  }

  // 任务写操作后统一重算阶段与项目进度
  private async afterTaskMutation(projectId: number, stageId: number | null) {
    if (stageId) await this.stageService.recalcProgress(stageId);
    await this.projectService.recalcProgress(projectId);
  }

  private async notifyAssignee(userId: number, title: string, content: string) {
    const ctx = RequestContext.get();
    await this.notice.create(
      { title, content, noticeType: 1, targetType: 1, targetIds: [userId], status: 1, channels: ["station"] },
      ctx?.userId ?? 0,
    );
  }

  // 补充任务的负责人姓名、所属项目名、所属阶段名
  private async enrichTasks(items: Array<Record<string, unknown>>) {
    if (items.length === 0) return items;
    const assigneeIds = Array.from(new Set(items.map((t) => t.assigneeId as number).filter((v): v is number => !!v)));
    const projectIds = Array.from(new Set(items.map((t) => t.projectId as number)));
    const stageIds = Array.from(new Set(items.map((t) => t.stageId as number).filter((v): v is number => !!v)));

    const [users, projects, stages] = await Promise.all([
      assigneeIds.length ? this.prisma.sysUser.findMany({ where: { id: { in: assigneeIds } }, select: { id: true, username: true, nickname: true } }) : Promise.resolve([]),
      this.prisma.project.findMany({ where: { id: { in: projectIds } }, select: { id: true, name: true } }),
      stageIds.length ? this.prisma.projectStage.findMany({ where: { id: { in: stageIds } }, select: { id: true, name: true } }) : Promise.resolve([]),
    ]);
    const userMap = new Map(users.map((u) => [u.id, u]));
    const projectMap = new Map(projects.map((p) => [p.id, p]));
    const stageMap = new Map(stages.map((s) => [s.id, s]));

    return items.map((t) => {
      const u = userMap.get(t.assigneeId as number);
      return {
        ...t,
        assigneeName: u ? u.nickname || u.username : null,
        projectName: projectMap.get(t.projectId as number)?.name ?? null,
        stageName: stageMap.get(t.stageId as number)?.name ?? null,
      };
    });
  }

  private async ensureProject(projectId: number) {
    const project = await this.prisma.project.findUnique({ where: { id: projectId } });
    if (!project) throw new BadRequestException("项目不存在");
  }

  private async ensureStage(stageId: number, projectId: number) {
    const stage = await this.prisma.projectStage.findUnique({ where: { id: stageId } });
    if (!stage || stage.projectId !== projectId) {
      throw new BadRequestException("阶段不存在或不属于该项目");
    }
  }

  private async ensureParent(parentId: number, projectId: number) {
    const parent = await this.prisma.projectTask.findUnique({ where: { id: parentId } });
    if (!parent || parent.projectId !== projectId) {
      throw new BadRequestException("上级任务不存在或不属于该项目");
    }
  }
}
