import { Injectable, BadRequestException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { BaseCrudService } from "../common/services/base-crud.service";
import { ProjectActivityService } from "./activity.service";
import { CreateCostDto, UpdateCostDto, QueryCostDto } from "./dto/cost.dto";

@Injectable()
export class ProjectCostService extends BaseCrudService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ProjectActivityService,
  ) {
    super();
  }

  protected get delegate() {
    return this.prisma.projectCost;
  }

  protected readonly notFoundMessage = "成本记录不存在";

  async list(query: QueryCostDto) {
    const where: Record<string, unknown> = {};
    if (query.projectId) where.projectId = query.projectId;
    if (query.budgetId) where.budgetId = query.budgetId;
    const result = await this.paginate({
      where,
      page: query.page,
      pageSize: query.pageSize,
      orderBy: [{ costDate: "desc" }, { createdAt: "desc" }],
    });
    const agg = await this.prisma.projectCost.aggregate({ where, _sum: { amount: true } });
    (result as unknown as Record<string, unknown>).totalCost = agg._sum.amount ?? 0;
    return result;
  }

  async create(dto: CreateCostDto) {
    const project = await this.prisma.project.findUnique({ where: { id: dto.projectId } });
    if (!project) throw new BadRequestException("项目不存在");
    const cost = await this.prisma.projectCost.create({
      data: {
        projectId: dto.projectId,
        budgetId: dto.budgetId ?? null,
        name: dto.name,
        category: dto.category ?? null,
        amount: dto.amount,
        costDate: dto.costDate ? new Date(dto.costDate) : null,
        source: dto.source ?? 0,
        remark: dto.remark ?? null,
      },
    });
    await this.activity.record({
      projectId: dto.projectId,
      action: "cost.create",
      targetType: "cost",
      targetId: cost.id,
      detail: { name: dto.name, amount: dto.amount },
    });
    return cost;
  }

  async update(id: number, dto: UpdateCostDto) {
    await this.findOneOrThrow(id);
    const data: Record<string, unknown> = { ...dto };
    if (dto.costDate !== undefined) data.costDate = dto.costDate ? new Date(dto.costDate) : null;
    delete (data as { projectId?: number }).projectId;
    return this.prisma.projectCost.update({ where: { id }, data });
  }

  async remove(id: number) {
    const cost = await this.findOneOrThrow<{ projectId: number }>(id);
    await this.prisma.projectCost.delete({ where: { id } });
    await this.activity.record({
      projectId: cost.projectId,
      action: "cost.remove",
      targetType: "cost",
      targetId: id,
    });
    return { id };
  }
}
