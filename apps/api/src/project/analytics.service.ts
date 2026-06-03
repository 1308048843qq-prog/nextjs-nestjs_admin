import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { ProjectDerivedService } from "./derived.service";

/**
 * 决策版（数据分析层）只读聚合服务。
 * 不新增数据模型，纯粹聚合 Phase 1~4 已有的项目/任务/风险/工时/预算/成本数据。
 * 实际成本统一取派生口径：人力成本(工时×费率) + 非人力实际支出。
 * 所有查询经由 PrismaService 的 $extends 拦截器自动注入租户隔离与逻辑删除过滤。
 */
@Injectable()
export class ProjectAnalyticsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly derived: ProjectDerivedService,
  ) {}

  /** 项目总览：项目/任务/风险/工时/成本的全局计数 */
  async overview() {
    const [projects, tasks, overdueTasks, risks, hoursAgg, costAgg, budgetAgg, labor] = await Promise.all([
      this.prisma.project.groupBy({ by: ["status"], _count: { _all: true } }),
      this.prisma.projectTask.groupBy({ by: ["status"], _count: { _all: true } }),
      this.prisma.projectTask.count({
        where: { dueDate: { lt: new Date() }, status: { in: [0, 1] } },
      }),
      this.prisma.projectRisk.groupBy({ by: ["level"], _count: { _all: true } }),
      this.prisma.projectTimelog.aggregate({ _sum: { hours: true } }),
      this.prisma.projectCost.aggregate({ _sum: { amount: true } }),
      this.prisma.projectBudget.aggregate({ _sum: { amount: true } }),
      this.derived.globalLaborCost(),
    ]);

    const projectStatus = this.fillCounts(projects, "status", 4);
    const taskStatus = this.fillCounts(tasks, "status", 4);
    const totalProjects = projectStatus.reduce((s, x) => s + x.count, 0);
    const totalTasks = taskStatus.reduce((s, x) => s + x.count, 0);
    const doneTasks = taskStatus.find((x) => x.key === 2)?.count ?? 0;

    return {
      project: {
        total: totalProjects,
        draft: projectStatus.find((x) => x.key === 0)?.count ?? 0,
        active: projectStatus.find((x) => x.key === 1)?.count ?? 0,
        completed: projectStatus.find((x) => x.key === 2)?.count ?? 0,
        closed: projectStatus.find((x) => x.key === 3)?.count ?? 0,
        statusDist: projectStatus,
      },
      task: {
        total: totalTasks,
        done: doneTasks,
        overdue: overdueTasks,
        completionRate: totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0,
        statusDist: taskStatus,
      },
      risk: {
        total: this.fillCounts(risks, "level", 4).reduce((s, x) => s + x.count, 0),
        levelDist: this.fillCounts(risks, "level", 4),
      },
      cost: {
        totalHours: hoursAgg._sum.hours ?? 0,
        laborCost: labor.total,
        expenseCost: costAgg._sum.amount ?? 0,
        totalCost: Math.round((labor.total + (costAgg._sum.amount ?? 0)) * 100) / 100,
        totalBudget: budgetAgg._sum.amount ?? 0,
      },
    };
  }

  /** 进度分析：每个项目的进度条 + 进度区间分布 */
  async progress() {
    const projects = await this.prisma.project.findMany({
      where: { status: { in: [0, 1, 2] } },
      select: { id: true, name: true, status: true, progress: true, planEnd: true },
      orderBy: [{ progress: "asc" }],
    });
    const buckets = [
      { key: "0-25", min: 0, max: 25, count: 0 },
      { key: "26-50", min: 26, max: 50, count: 0 },
      { key: "51-75", min: 51, max: 75, count: 0 },
      { key: "76-99", min: 76, max: 99, count: 0 },
      { key: "100", min: 100, max: 100, count: 0 },
    ];
    const now = new Date();
    for (const p of projects) {
      const b = buckets.find((x) => p.progress >= x.min && p.progress <= x.max);
      if (b) b.count++;
    }
    const delayed = projects.filter(
      (p) => p.planEnd && p.planEnd < now && p.progress < 100 && p.status !== 2,
    );
    return { projects, distribution: buckets, delayedProjects: delayed };
  }

  /** 任务完成分析：按状态分布 + 逾期 + 按负责人统计 */
  async taskAnalysis(projectId?: number) {
    const where: Record<string, unknown> = {};
    if (projectId) where.projectId = projectId;
    const [statusGroup, overdue, byAssignee] = await Promise.all([
      this.prisma.projectTask.groupBy({ by: ["status"], where, _count: { _all: true } }),
      this.prisma.projectTask.count({
        where: { ...where, dueDate: { lt: new Date() }, status: { in: [0, 1] } },
      }),
      this.prisma.projectTask.groupBy({
        by: ["assigneeId"],
        where,
        _count: { _all: true },
      }),
    ]);
    const statusDist = this.fillCounts(statusGroup, "status", 4);
    const total = statusDist.reduce((s, x) => s + x.count, 0);
    const done = statusDist.find((x) => x.key === 2)?.count ?? 0;
    return {
      total,
      done,
      overdue,
      completionRate: total > 0 ? Math.round((done / total) * 100) : 0,
      statusDist,
      byAssignee: byAssignee.map((x) => ({ assigneeId: x.assigneeId, count: x._count._all })),
    };
  }

  /** 工时投入分析：按人/按项目聚合 */
  async timelogAnalysis(projectId?: number) {
    const where: Record<string, unknown> = {};
    if (projectId) where.projectId = projectId;
    const [byUser, byProject, totalAgg] = await Promise.all([
      this.prisma.projectTimelog.groupBy({ by: ["userId"], where, _sum: { hours: true } }),
      this.prisma.projectTimelog.groupBy({ by: ["projectId"], where, _sum: { hours: true } }),
      this.prisma.projectTimelog.aggregate({ where, _sum: { hours: true } }),
    ]);
    return {
      totalHours: totalAgg._sum.hours ?? 0,
      byUser: byUser.map((x) => ({ userId: x.userId, hours: x._sum.hours ?? 0 })),
      byProject: byProject.map((x) => ({ projectId: x.projectId, hours: x._sum.hours ?? 0 })),
    };
  }

  /** 成本分析：预算 vs 实际成本(人力折算 + 非人力支出) + 按类别 */
  async costAnalysis(projectId?: number) {
    const where: Record<string, unknown> = {};
    if (projectId) where.projectId = projectId;
    const [budgetAgg, expenseAgg, expenseByCategory, labor] = await Promise.all([
      this.prisma.projectBudget.aggregate({ where, _sum: { amount: true } }),
      this.prisma.projectCost.aggregate({ where, _sum: { amount: true } }),
      this.prisma.projectCost.groupBy({ by: ["category"], where, _sum: { amount: true } }),
      projectId ? this.derived.laborCost(projectId) : this.derived.globalLaborCost(),
    ]);
    const totalBudget = budgetAgg._sum.amount ?? 0;
    const laborCost = labor.total;
    const expenseCost = expenseAgg._sum.amount ?? 0;
    const totalCost = Math.round((laborCost + expenseCost) * 100) / 100;
    return {
      totalBudget,
      laborCost,
      expenseCost,
      totalCost,
      variance: Math.round((totalBudget - totalCost) * 100) / 100,
      usageRate: totalBudget > 0 ? Math.round((totalCost / totalBudget) * 100) : 0,
      overBudget: totalCost > totalBudget,
      byCategory: expenseByCategory.map((x) => ({
        category: x.category ?? "未分类",
        amount: x._sum.amount ?? 0,
      })),
    };
  }

  /** 风险分析：按等级/状态分布 */
  async riskAnalysis(projectId?: number) {
    const where: Record<string, unknown> = {};
    if (projectId) where.projectId = projectId;
    const [byLevel, byStatus] = await Promise.all([
      this.prisma.projectRisk.groupBy({ by: ["level"], where, _count: { _all: true } }),
      this.prisma.projectRisk.groupBy({ by: ["status"], where, _count: { _all: true } }),
    ]);
    const levelDist = this.fillCounts(byLevel, "level", 4);
    return {
      total: levelDist.reduce((s, x) => s + x.count, 0),
      high: (levelDist.find((x) => x.key === 3)?.count ?? 0) + (levelDist.find((x) => x.key === 4)?.count ?? 0),
      levelDist,
      statusDist: this.fillCounts(byStatus, "status", 3),
    };
  }

  /**
   * 项目健康度评分（0-100）。综合：进度达成、任务逾期率、高风险数、预算使用率。
   * 评分越高越健康，并给出健康等级与扣分明细。
   */
  async health(projectId: number) {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true, name: true, progress: true, status: true, planEnd: true },
    });
    if (!project) return null;

    const [taskTotal, overdue, highRisk, costSummary] = await Promise.all([
      this.prisma.projectTask.count({ where: { projectId } }),
      this.prisma.projectTask.count({
        where: { projectId, dueDate: { lt: new Date() }, status: { in: [0, 1] } },
      }),
      this.prisma.projectRisk.count({ where: { projectId, level: { in: [3, 4] }, status: { in: [0, 1] } } }),
      this.derived.costSummary(projectId),
    ]);

    const overdueRate = taskTotal > 0 ? overdue / taskTotal : 0;
    const totalBudget = costSummary.totalBudget;
    const totalCost = costSummary.actualCost;
    const usageRate = totalBudget > 0 ? totalCost / totalBudget : 0;

    // 扣分项
    const deductions: { reason: string; points: number }[] = [];
    let score = 100;

    const overduePenalty = Math.round(overdueRate * 40);
    if (overduePenalty > 0) {
      score -= overduePenalty;
      deductions.push({ reason: "task.overdue", points: overduePenalty });
    }
    const riskPenalty = Math.min(highRisk * 8, 30);
    if (riskPenalty > 0) {
      score -= riskPenalty;
      deductions.push({ reason: "risk.high", points: riskPenalty });
    }
    if (usageRate > 1) {
      const budgetPenalty = Math.min(Math.round((usageRate - 1) * 50), 20);
      score -= budgetPenalty;
      deductions.push({ reason: "budget.over", points: budgetPenalty });
    }
    // 进度滞后（已过计划结束时间但进度<100）
    if (project.planEnd && project.planEnd < new Date() && project.progress < 100 && project.status !== 2) {
      score -= 10;
      deductions.push({ reason: "progress.delayed", points: 10 });
    }
    score = Math.max(0, Math.min(100, score));

    const level = score >= 80 ? "healthy" : score >= 60 ? "warning" : "critical";
    return {
      projectId: project.id,
      name: project.name,
      score,
      level,
      metrics: {
        progress: project.progress,
        taskTotal,
        overdue,
        overdueRate: Math.round(overdueRate * 100),
        highRisk,
        totalBudget,
        totalCost,
        usageRate: Math.round(usageRate * 100),
      },
      deductions,
    };
  }

  /** 管理驾驶舱：总览 + 全部项目健康度榜单 */
  async cockpit() {
    const [overview, projects] = await Promise.all([
      this.overview(),
      this.prisma.project.findMany({
        where: { status: { in: [0, 1, 2] } },
        select: { id: true },
        orderBy: [{ createdAt: "desc" }],
      }),
    ]);
    const healthList = (await Promise.all(projects.map((p) => this.health(p.id)))).filter(
      (x): x is NonNullable<typeof x> => x !== null,
    );
    healthList.sort((a, b) => a.score - b.score);
    const counts = { healthy: 0, warning: 0, critical: 0 };
    for (const h of healthList) counts[h.level as keyof typeof counts]++;
    return { overview, healthCounts: counts, healthList };
  }

  /** 把 groupBy 结果补齐为固定长度的 0..n 分布 */
  private fillCounts(
    rows: { _count: { _all: number } }[] & Record<string, unknown>[],
    field: string,
    maxKey: number,
  ) {
    const result: { key: number; count: number }[] = [];
    for (let k = 0; k <= maxKey; k++) {
      const row = rows.find((r) => (r as Record<string, unknown>)[field] === k);
      result.push({ key: k, count: row ? row._count._all : 0 });
    }
    return result;
  }
}
