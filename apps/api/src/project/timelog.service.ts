import { Injectable, BadRequestException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { BaseCrudService } from "../common/services/base-crud.service";
import { ProjectActivityService } from "./activity.service";
import { enrichUserNames } from "./risk.service";
import { CreateTimelogDto, UpdateTimelogDto, QueryTimelogDto } from "./dto/timelog.dto";

@Injectable()
export class ProjectTimelogService extends BaseCrudService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ProjectActivityService,
  ) {
    super();
  }

  protected get delegate() {
    return this.prisma.projectTimelog;
  }

  protected readonly notFoundMessage = "工时记录不存在";

  async list(query: QueryTimelogDto) {
    const where: Record<string, unknown> = {};
    if (query.projectId) where.projectId = query.projectId;
    if (query.userId) where.userId = query.userId;
    const result = await this.paginate({
      where,
      page: query.page,
      pageSize: query.pageSize,
      orderBy: [{ workDate: "desc" }, { createdAt: "desc" }],
    });
    result.items = await enrichUserNames(this.prisma, result.items, ["userId"]);
    // 汇总工时合计（按当前过滤条件）
    const agg = await this.prisma.projectTimelog.aggregate({
      where,
      _sum: { hours: true },
    });
    (result as unknown as Record<string, unknown>).totalHours = agg._sum.hours ?? 0;
    return result;
  }

  async create(dto: CreateTimelogDto) {
    const project = await this.prisma.project.findUnique({ where: { id: dto.projectId } });
    if (!project) throw new BadRequestException("项目不存在");
    const log = await this.prisma.projectTimelog.create({
      data: {
        projectId: dto.projectId,
        taskId: dto.taskId ?? null,
        userId: dto.userId,
        workDate: new Date(dto.workDate),
        hours: dto.hours,
        description: dto.description ?? null,
      },
    });
    await this.activity.record({
      projectId: dto.projectId,
      action: "timelog.create",
      targetType: "timelog",
      targetId: log.id,
      detail: { hours: dto.hours },
    });
    return log;
  }

  async update(id: number, dto: UpdateTimelogDto) {
    await this.findOneOrThrow(id);
    const data: Record<string, unknown> = { ...dto };
    if (dto.workDate !== undefined) data.workDate = new Date(dto.workDate);
    delete (data as { projectId?: number }).projectId;
    return this.prisma.projectTimelog.update({ where: { id }, data });
  }

  async remove(id: number) {
    const log = await this.findOneOrThrow<{ projectId: number }>(id);
    await this.prisma.projectTimelog.delete({ where: { id } });
    await this.activity.record({
      projectId: log.projectId,
      action: "timelog.remove",
      targetType: "timelog",
      targetId: id,
    });
    return { id };
  }
}
