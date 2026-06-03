import { Injectable, BadRequestException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { BaseCrudService } from "../common/services/base-crud.service";
import { RequestContext } from "../common/context/request-context";
import { NoticeService } from "../sys/notice/notice.service";
import { ProjectActivityService } from "./activity.service";
import { CreateProjectDto } from "./dto/create-project.dto";
import { UpdateProjectDto } from "./dto/update-project.dto";
import { QueryProjectDto } from "./dto/query-project.dto";

@Injectable()
export class ProjectService extends BaseCrudService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ProjectActivityService,
    private readonly notice: NoticeService,
  ) {
    super();
  }

  protected get delegate() {
    return this.prisma.project;
  }

  protected readonly notFoundMessage = "项目不存在";

  // 分页查询项目台账：支持名称/编号模糊、类型/状态/优先级精确过滤，并补充负责人与统计信息
  async findAll(query: QueryProjectDto) {
    const where: Record<string, unknown> = {};
    if (query.name) where.name = { contains: query.name };
    if (query.projectNo) where.projectNo = { contains: query.projectNo };
    if (query.projectType) where.projectType = query.projectType;
    if (query.status !== undefined) where.status = query.status;
    if (query.priority !== undefined) where.priority = query.priority;
    if (query.groupId !== undefined) {
      // 选中分组时，连同其所有子孙分组的项目一并返回
      const groupIds = await this.collectGroupIds(query.groupId);
      where.groupId = { in: groupIds };
    }

    const result = await this.paginate({
      where,
      page: query.page,
      pageSize: query.pageSize,
      orderBy: [{ sort: "asc" }, { id: "desc" }],
    });

    const enriched = await this.enrichProjects(result.items);
    return { ...result, items: enriched };
  }

  // 项目详情：含负责人、成员/阶段/任务统计
  async findOne(id: number) {
    const project = await this.findOneOrThrow<Record<string, unknown>>(id);
    const [enriched] = await this.enrichProjects([project]);
    return enriched;
  }

  // 创建项目：自动生成编号、校验唯一、把负责人写入成员表、记录动态
  async create(dto: CreateProjectDto) {
    const ctx = RequestContext.get();
    const projectNo = dto.projectNo?.trim() || (await this.generateProjectNo());
    // 未显式指定负责人时，默认以创建人为负责人
    const ownerId = dto.ownerId ?? (ctx?.userId ? ctx.userId : null);

    const dup = await this.prisma.project.findFirst({ where: { projectNo } });
    if (dup) throw new BadRequestException("项目编号已存在");

    const project = await this.prisma.project.create({
      data: {
        projectNo,
        name: dto.name,
        groupId: dto.groupId ?? null,
        projectType: dto.projectType ?? null,
        priority: dto.priority ?? 2,
        status: dto.status ?? 0,
        ownerId,
        description: dto.description ?? null,
        progress: dto.progress ?? 0,
        planStart: dto.planStart ? new Date(dto.planStart) : null,
        planEnd: dto.planEnd ? new Date(dto.planEnd) : null,
        sort: dto.sort ?? 0,
        remark: dto.remark ?? null,
      },
    });

    // 负责人自动登记为项目成员（角色：负责人）
    if (ownerId) {
      await this.prisma.projectMember.create({
        data: { projectId: project.id, userId: ownerId, roleType: 1 },
      });
    }

    await this.activity.record({
      projectId: project.id,
      action: "project.create",
      targetType: "project",
      targetId: project.id,
      detail: { name: project.name },
    });

    return project;
  }

  // 更新项目基础信息
  async update(id: number, dto: UpdateProjectDto) {
    await this.findOneOrThrow(id);

    if (dto.projectNo) {
      const dup = await this.prisma.project.findFirst({
        where: { projectNo: dto.projectNo, NOT: { id } },
      });
      if (dup) throw new BadRequestException("项目编号已存在");
    }

    const project = await this.prisma.project.update({
      where: { id },
      data: {
        projectNo: dto.projectNo,
        name: dto.name,
        groupId: dto.groupId,
        projectType: dto.projectType,
        priority: dto.priority,
        status: dto.status,
        ownerId: dto.ownerId,
        description: dto.description,
        progress: dto.progress,
        planStart: dto.planStart ? new Date(dto.planStart) : undefined,
        planEnd: dto.planEnd ? new Date(dto.planEnd) : undefined,
        sort: dto.sort,
        remark: dto.remark,
      },
    });

    await this.activity.record({
      projectId: id,
      action: "project.update",
      targetType: "project",
      targetId: id,
    });

    return project;
  }

  // 项目状态流转：0草稿 1进行中 2已完成 3已关闭；完成/关闭时记录实际结束时间并通知成员
  async changeStatus(id: number, status: number) {
    const project = await this.findOneOrThrow<{ status: number; name: string }>(id);

    const actualEnd = status === 2 || status === 3 ? new Date() : null;
    const updated = await this.prisma.project.update({
      where: { id },
      data: { status, actualEnd },
    });

    await this.activity.record({
      projectId: id,
      action: "project.statusChange",
      targetType: "project",
      targetId: id,
      detail: { from: project.status, to: status },
    });

    await this.notifyMembers(
      id,
      "项目状态变更提醒",
      `项目「${project.name}」状态已更新`,
    );

    return updated;
  }

  // 归档 / 取消归档项目：archivedAt 非空表示已归档
  async setArchived(id: number, archived: boolean) {
    const project = await this.findOneOrThrow<{ name: string }>(id);
    const updated = await this.prisma.project.update({
      where: { id },
      data: { archivedAt: archived ? new Date() : null },
    });
    await this.activity.record({
      projectId: id,
      action: archived ? "project.archive" : "project.unarchive",
      targetType: "project",
      targetId: id,
      detail: { name: project.name },
    });
    return updated;
  }

  // 删除项目：连同成员/阶段/任务一并逻辑删除
  async remove(id: number) {
    await this.findOneOrThrow(id);
    await this.prisma.$transaction([
      this.prisma.projectTask.updateMany({ where: { projectId: id }, data: { deleted: 1 } }),
      this.prisma.projectStage.updateMany({ where: { projectId: id }, data: { deleted: 1 } }),
      this.prisma.projectMember.updateMany({ where: { projectId: id }, data: { deleted: 1 } }),
      this.prisma.project.update({ where: { id }, data: { deleted: 1 } }),
    ]);
    return { id };
  }

  // 重算项目整体进度：已完成任务数 / 总任务数（无任务则保持手动进度）
  async recalcProgress(projectId: number) {
    // 任务组(taskType=1)为汇总分组线，不计入进度统计
    const total = await this.prisma.projectTask.count({ where: { projectId, taskType: { not: 1 } } });
    if (total === 0) return;
    const done = await this.prisma.projectTask.count({
      where: { projectId, status: 2, taskType: { not: 1 } },
    });
    const progress = Math.round((done / total) * 100);
    await this.prisma.project.update({ where: { id: projectId }, data: { progress } });
  }

  // 收集某分组及其所有子孙分组的 id（用于按分组筛选项目时包含下级）
  private async collectGroupIds(rootId: number): Promise<number[]> {
    const all = await this.prisma.projectGroup.findMany({
      select: { id: true, parentId: true },
    });
    const childrenMap = new Map<number, number[]>();
    all.forEach((g) => {
      if (g.parentId != null) {
        const arr = childrenMap.get(g.parentId) ?? [];
        arr.push(g.id);
        childrenMap.set(g.parentId, arr);
      }
    });
    const result: number[] = [];
    const stack = [rootId];
    while (stack.length) {
      const cur = stack.pop()!;
      result.push(cur);
      stack.push(...(childrenMap.get(cur) ?? []));
    }
    return result;
  }

  // 生成租户内项目编号：PRJ-YYYYMM-NNN
  private async generateProjectNo(): Promise<string> {
    const now = new Date();
    const ym = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}`;
    const prefix = `PRJ-${ym}-`;
    const count = await this.prisma.project.count({
      where: { projectNo: { startsWith: prefix } },
    });
    return `${prefix}${String(count + 1).padStart(3, "0")}`;
  }

  // 给项目全部成员推送站内通知（复用通知中心 + WebSocket）
  private async notifyMembers(projectId: number, title: string, content: string) {
    const ctx = RequestContext.get();
    const members = await this.prisma.projectMember.findMany({
      where: { projectId },
      select: { userId: true },
    });
    const userIds = members.map((m) => m.userId);
    if (userIds.length === 0) return;
    await this.notice.create(
      {
        title,
        content,
        noticeType: 1,
        targetType: 1,
        targetIds: userIds,
        status: 1,
        channels: ["station"],
      },
      ctx?.userId ?? 0,
    );
  }

  // 批量补充负责人姓名与成员/阶段/任务统计
  private async enrichProjects(items: Array<Record<string, unknown>>) {
    if (items.length === 0) return items;
    const ownerIds = Array.from(
      new Set(items.map((p) => p.ownerId as number).filter((v): v is number => !!v)),
    );
    const owners = ownerIds.length
      ? await this.prisma.sysUser.findMany({
          where: { id: { in: ownerIds } },
          select: { id: true, nickname: true, username: true },
        })
      : [];
    const ownerMap = new Map(owners.map((u) => [u.id, u]));

    const groupIds = Array.from(
      new Set(items.map((p) => p.groupId as number).filter((v): v is number => !!v)),
    );
    const groups = groupIds.length
      ? await this.prisma.projectGroup.findMany({
          where: { id: { in: groupIds } },
          select: { id: true, name: true },
        })
      : [];
    const groupMap = new Map(groups.map((g) => [g.id, g.name]));

    const projectIds = items.map((p) => p.id as number);
    const [memberGroups, taskGroups, doneGroups] = await Promise.all([
      this.prisma.projectMember.groupBy({ by: ["projectId"], where: { projectId: { in: projectIds } }, _count: { _all: true } }),
      this.prisma.projectTask.groupBy({ by: ["projectId"], where: { projectId: { in: projectIds } }, _count: { _all: true } }),
      this.prisma.projectTask.groupBy({ by: ["projectId"], where: { projectId: { in: projectIds }, status: 2 }, _count: { _all: true } }),
    ]);
    const memberCount = new Map(memberGroups.map((g) => [g.projectId, g._count._all]));
    const taskCount = new Map(taskGroups.map((g) => [g.projectId, g._count._all]));
    const doneCount = new Map(doneGroups.map((g) => [g.projectId, g._count._all]));

    return items.map((p) => {
      const owner = ownerMap.get(p.ownerId as number);
      return {
        ...p,
        ownerName: owner ? owner.nickname || owner.username : null,
        groupName: groupMap.get(p.groupId as number) ?? null,
        memberCount: memberCount.get(p.id as number) ?? 0,
        taskCount: taskCount.get(p.id as number) ?? 0,
        taskDoneCount: doneCount.get(p.id as number) ?? 0,
      };
    });
  }
}
