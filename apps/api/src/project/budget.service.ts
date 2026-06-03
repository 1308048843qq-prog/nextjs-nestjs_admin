import { Injectable, BadRequestException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { BaseCrudService } from "../common/services/base-crud.service";
import { ProjectActivityService } from "./activity.service";
import { ProjectDerivedService } from "./derived.service";
import { CreateBudgetDto, UpdateBudgetDto, QueryBudgetDto } from "./dto/budget.dto";

@Injectable()
export class ProjectBudgetService extends BaseCrudService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ProjectActivityService,
    private readonly derived: ProjectDerivedService,
  ) {
    super();
  }

  protected get delegate() {
    return this.prisma.projectBudget;
  }

  protected readonly notFoundMessage = "预算条目不存在";

  async list(query: QueryBudgetDto) {
    const where: Record<string, unknown> = {};
    if (query.projectId) where.projectId = query.projectId;
    const result = await this.paginate({
      where,
      page: query.page,
      pageSize: query.pageSize,
      orderBy: [{ createdAt: "desc" }],
    });
    const agg = await this.prisma.projectBudget.aggregate({ where, _sum: { amount: true } });
    (result as unknown as Record<string, unknown>).totalBudget = agg._sum.amount ?? 0;
    return result;
  }

  async create(dto: CreateBudgetDto) {
    const project = await this.prisma.project.findUnique({ where: { id: dto.projectId } });
    if (!project) throw new BadRequestException("项目不存在");
    const budget = await this.prisma.projectBudget.create({
      data: {
        projectId: dto.projectId,
        name: dto.name,
        category: dto.category ?? null,
        amount: dto.amount,
        remark: dto.remark ?? null,
      },
    });
    await this.activity.record({
      projectId: dto.projectId,
      action: "budget.create",
      targetType: "budget",
      targetId: budget.id,
      detail: { name: dto.name, amount: dto.amount },
    });
    return budget;
  }

  async update(id: number, dto: UpdateBudgetDto) {
    await this.findOneOrThrow(id);
    const data: Record<string, unknown> = { ...dto };
    delete (data as { projectId?: number }).projectId;
    return this.prisma.projectBudget.update({ where: { id }, data });
  }

  async remove(id: number) {
    const budget = await this.findOneOrThrow<{ projectId: number }>(id);
    await this.prisma.projectBudget.delete({ where: { id } });
    await this.activity.record({
      projectId: budget.projectId,
      action: "budget.remove",
      targetType: "budget",
      targetId: id,
    });
    return { id };
  }

  /** 预算 vs 实际成本汇总（实际成本取派生口径：人力折算 + 非人力支出） */
  async summary(projectId: number) {
    const s = await this.derived.costSummary(projectId);
    return {
      projectId,
      totalBudget: s.totalBudget,
      laborCost: s.laborCost,
      expenseCost: s.expenseCost,
      totalCost: s.actualCost,
      variance: s.variance,
      usageRate: s.executionRate,
      overBudget: s.overBudget,
    };
  }
}
