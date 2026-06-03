import { Injectable, BadRequestException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { BaseCrudService } from "../common/services/base-crud.service";
import { ProjectActivityService } from "./activity.service";
import { CreateStageDto, UpdateStageDto, QueryStageDto } from "./dto/stage.dto";

@Injectable()
export class ProjectStageService extends BaseCrudService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ProjectActivityService,
  ) {
    super();
  }

  protected get delegate() {
    return this.prisma.projectStage;
  }

  protected readonly notFoundMessage = "项目阶段不存在";

  // 按项目查询阶段（含每个阶段的任务统计），按 sort 升序排列
  async listByProject(query: QueryStageDto) {
    const stages = await this.prisma.projectStage.findMany({
      where: { projectId: query.projectId },
      orderBy: [{ sort: "asc" }, { id: "asc" }],
    });
    if (stages.length === 0) return stages;

    const stageIds = stages.map((s) => s.id);
    const [taskGroups, doneGroups] = await Promise.all([
      this.prisma.projectTask.groupBy({ by: ["stageId"], where: { stageId: { in: stageIds } }, _count: { _all: true } }),
      this.prisma.projectTask.groupBy({ by: ["stageId"], where: { stageId: { in: stageIds }, status: 2 }, _count: { _all: true } }),
    ]);
    const taskCount = new Map(taskGroups.map((g) => [g.stageId, g._count._all]));
    const doneCount = new Map(doneGroups.map((g) => [g.stageId, g._count._all]));

    return stages.map((s) => ({
      ...s,
      taskCount: taskCount.get(s.id) ?? 0,
      taskDoneCount: doneCount.get(s.id) ?? 0,
    }));
  }

  async findOne(id: number) {
    return this.findOneOrThrow(id);
  }

  async create(dto: CreateStageDto) {
    await this.ensureProject(dto.projectId);
    const stage = await this.prisma.projectStage.create({
      data: {
        projectId: dto.projectId,
        name: dto.name,
        ownerId: dto.ownerId ?? null,
        status: dto.status ?? 0,
        progress: dto.progress ?? 0,
        isMilestone: dto.isMilestone ?? 0,
        planStart: dto.planStart ? new Date(dto.planStart) : null,
        planEnd: dto.planEnd ? new Date(dto.planEnd) : null,
        sort: dto.sort ?? 0,
        remark: dto.remark ?? null,
      },
    });
    await this.activity.record({
      projectId: dto.projectId,
      action: "stage.create",
      targetType: "stage",
      targetId: stage.id,
      detail: { name: stage.name },
    });
    return stage;
  }

  async update(id: number, dto: UpdateStageDto) {
    const stage = await this.findOneOrThrow<{ projectId: number }>(id);
    const updated = await this.prisma.projectStage.update({
      where: { id },
      data: {
        name: dto.name,
        ownerId: dto.ownerId,
        status: dto.status,
        progress: dto.progress,
        isMilestone: dto.isMilestone,
        planStart: dto.planStart ? new Date(dto.planStart) : undefined,
        planEnd: dto.planEnd ? new Date(dto.planEnd) : undefined,
        sort: dto.sort,
        remark: dto.remark,
      },
    });
    await this.activity.record({
      projectId: stage.projectId,
      action: "stage.update",
      targetType: "stage",
      targetId: id,
    });
    return updated;
  }

  async remove(id: number) {
    const stage = await this.findOneOrThrow<{ projectId: number }>(id);
    const taskCount = await this.prisma.projectTask.count({ where: { stageId: id } });
    if (taskCount > 0) {
      throw new BadRequestException("该阶段下存在任务，请先移除或转移任务后再删除");
    }
    await this.prisma.projectStage.delete({ where: { id } });
    await this.activity.record({
      projectId: stage.projectId,
      action: "stage.remove",
      targetType: "stage",
      targetId: id,
    });
    return { id };
  }

  // 重算阶段进度：阶段下已完成任务数 / 总任务数
  async recalcProgress(stageId: number) {
    // 任务组(taskType=1)为汇总分组线，不计入进度统计
    const total = await this.prisma.projectTask.count({ where: { stageId, taskType: { not: 1 } } });
    if (total === 0) return;
    const done = await this.prisma.projectTask.count({ where: { stageId, status: 2, taskType: { not: 1 } } });
    const progress = Math.round((done / total) * 100);
    const status = progress >= 100 ? 2 : progress > 0 ? 1 : 0;
    await this.prisma.projectStage.update({ where: { id: stageId }, data: { progress, status } });
  }

  private async ensureProject(projectId: number) {
    const project = await this.prisma.project.findUnique({ where: { id: projectId } });
    if (!project) throw new BadRequestException("项目不存在");
  }
}
