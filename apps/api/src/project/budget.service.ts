import { Injectable, BadRequestException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { BaseCrudService } from "../common/services/base-crud.service";
import { ProjectActivityService } from "./activity.service";
import { CreateBudgetDto, UpdateBudgetDto, QueryBudgetDto } from "./dto/budget.dto";

@Injectable()
export class ProjectBudgetService extends BaseCrudService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activity: ProjectActivityService,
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

  /** 预算 vs 实际成本汇总（成本偏差分析） */
  async summary(projectId: number) {
    const [budgetAgg, costAgg] = await Promise.all([
      this.prisma.projectBudget.aggregate({ where: { projectId }, _sum: { amount: true } }),
      this.prisma.projectCost.aggregate({ where: { projectId }, _sum: { amount: true } }),
    ]);
    const totalBudget = budgetAgg._sum.amount ?? 0;
    const totalCost = costAgg._sum.amount ?? 0;
    const variance = totalBudget - totalCost;
    const usageRate = totalBudget > 0 ? Math.round((totalCost / totalBudget) * 100) : 0;
    return { projectId, totalBudget, totalCost, variance, usageRate, overBudget: totalCost > totalBudget };
  }
}
