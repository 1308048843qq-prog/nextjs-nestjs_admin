import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

/**
 * 派生指标只读聚合服务（大厂 PMO 口径）。
 *
 * 核心原则：经营/管控类指标一律由基础资料实时推算，不接受手工录入：
 *   - 实际人力成本 = Σ(工时填报.hours × 项目成员.costRate)
 *   - 实际成本     = 人力成本 + 非人力实际支出(ProjectCost)
 *   - 成本偏差     = 预算(ProjectBudget) − 实际成本
 *   - 资源利用率   = 成员承担的任务量 + 累计工时 + 折算人力成本
 *   - 人员负载     = 跨项目按人聚合 进行中/待办任务 + 累计工时
 *
 * 不做任何写库，所有查询经 PrismaService 的 $extends 拦截器自动注入租户隔离与逻辑删除过滤。
 */
@Injectable()
export class ProjectDerivedService {
  constructor(private readonly prisma: PrismaService) {}

  /** 取项目成员的 userId → 费率/昵称 映射 */
  private async memberMap(projectId: number) {
    const members = await this.prisma.projectMember.findMany({
      where: { projectId },
      select: { userId: true, roleType: true, costRate: true },
    });
    return new Map(members.map((m) => [m.userId, m]));
  }

  private async userNameMap(userIds: number[]) {
    if (userIds.length === 0) return new Map<number, string>();
    const users = await this.prisma.sysUser.findMany({
      where: { id: { in: userIds } },
      select: { id: true, username: true, nickname: true },
    });
    return new Map(users.map((u) => [u.id, u.nickname || u.username]));
  }

  /**
   * 实际人力成本：按项目内每个工时填报人，工时合计 × 该成员费率。
   * 返回总额 + 按人明细（供成本页只读展示）。
   */
  async laborCost(projectId: number) {
    const [hoursByUser, members] = await Promise.all([
      this.prisma.projectTimelog.groupBy({
        by: ["userId"],
        where: { projectId },
        _sum: { hours: true },
      }),
      this.memberMap(projectId),
    ]);
    const nameMap = await this.userNameMap(hoursByUser.map((h) => h.userId));

    let total = 0;
    const byUser = hoursByUser.map((h) => {
      const hours = h._sum.hours ?? 0;
      const rate = members.get(h.userId)?.costRate ?? 0;
      const cost = Math.round(hours * rate * 100) / 100;
      total += cost;
      return {
        userId: h.userId,
        userName: nameMap.get(h.userId) ?? null,
        hours,
        rate,
        cost,
      };
    });
    byUser.sort((a, b) => b.cost - a.cost);
    return { total: Math.round(total * 100) / 100, byUser };
  }

  /**
   * 成本汇总：人力成本(自动) + 非人力实际支出(录入) vs 预算 → 偏差/执行率。
   */
  async costSummary(projectId: number) {
    const [labor, expenseAgg, expenseByCat, budgetAgg, budgetByCat] = await Promise.all([
      this.laborCost(projectId),
      this.prisma.projectCost.aggregate({ where: { projectId }, _sum: { amount: true } }),
      this.prisma.projectCost.groupBy({
        by: ["category"],
        where: { projectId },
        _sum: { amount: true },
      }),
      this.prisma.projectBudget.aggregate({ where: { projectId }, _sum: { amount: true } }),
      this.prisma.projectBudget.groupBy({
        by: ["category"],
        where: { projectId },
        _sum: { amount: true },
      }),
    ]);

    const laborCost = labor.total;
    const expenseCost = expenseAgg._sum.amount ?? 0;
    const actualCost = Math.round((laborCost + expenseCost) * 100) / 100;
    const totalBudget = budgetAgg._sum.amount ?? 0;
    const variance = Math.round((totalBudget - actualCost) * 100) / 100;
    const executionRate = totalBudget > 0 ? Math.round((actualCost / totalBudget) * 100) : 0;

    return {
      projectId,
      laborCost,
      expenseCost,
      actualCost,
      totalBudget,
      variance,
      executionRate,
      overBudget: actualCost > totalBudget && totalBudget > 0,
      laborByUser: labor.byUser,
      expenseByCategory: expenseByCat.map((x) => ({
        category: x.category ?? null,
        amount: x._sum.amount ?? 0,
      })),
      budgetByCategory: budgetByCat.map((x) => ({
        category: x.category ?? null,
        amount: x._sum.amount ?? 0,
      })),
    };
  }

  /**
   * 全局人力成本：跨所有项目，按 (项目, 人) 工时 × 该项目成员费率折算。
   * 返回总额 + 按项目折算明细，供 overview / 全局成本分析 / 驾驶舱使用。
   */
  async globalLaborCost() {
    const [hoursByUserProject, members] = await Promise.all([
      this.prisma.projectTimelog.groupBy({
        by: ["projectId", "userId"],
        _sum: { hours: true },
      }),
      this.prisma.projectMember.findMany({ select: { projectId: true, userId: true, costRate: true } }),
    ]);
    const rateMap = new Map(members.map((m) => [`${m.projectId}:${m.userId}`, m.costRate]));
    const byProject = new Map<number, number>();
    let total = 0;
    for (const h of hoursByUserProject) {
      const rate = rateMap.get(`${h.projectId}:${h.userId}`) ?? 0;
      const cost = (h._sum.hours ?? 0) * rate;
      total += cost;
      byProject.set(h.projectId, (byProject.get(h.projectId) ?? 0) + cost);
    }
    for (const [k, v] of byProject) byProject.set(k, Math.round(v * 100) / 100);
    return { total: Math.round(total * 100) / 100, byProject };
  }

  /**
   * 资源利用率：项目成员承担的任务量（分配/进行中/逾期/完成）+ 累计工时 + 折算人力成本。
   * 全部由任务表与工时表推算，无手工分配比例。
   */
  async resourceUtilization(projectId: number) {
    const now = new Date();
    const [members, tasks, hoursByUser] = await Promise.all([
      this.prisma.projectMember.findMany({
        where: { projectId },
        select: { userId: true, roleType: true, costRate: true },
        orderBy: [{ roleType: "asc" }, { id: "asc" }],
      }),
      this.prisma.projectTask.findMany({
        where: { projectId, assigneeId: { not: null } },
        select: { assigneeId: true, status: true, dueDate: true },
      }),
      this.prisma.projectTimelog.groupBy({
        by: ["userId"],
        where: { projectId },
        _sum: { hours: true },
      }),
    ]);

    const hoursMap = new Map(hoursByUser.map((h) => [h.userId, h._sum.hours ?? 0]));
    const nameMap = await this.userNameMap(members.map((m) => m.userId));

    const taskStat = new Map<
      number,
      { assigned: number; open: number; overdue: number; done: number }
    >();
    for (const tk of tasks) {
      const uid = tk.assigneeId as number;
      const s = taskStat.get(uid) ?? { assigned: 0, open: 0, overdue: 0, done: 0 };
      s.assigned += 1;
      if (tk.status === 2) s.done += 1;
      else {
        s.open += 1;
        if (tk.dueDate && tk.dueDate < now) s.overdue += 1;
      }
      taskStat.set(uid, s);
    }

    const items = members.map((m) => {
      const stat = taskStat.get(m.userId) ?? { assigned: 0, open: 0, overdue: 0, done: 0 };
      const hours = hoursMap.get(m.userId) ?? 0;
      const laborCost = Math.round(hours * m.costRate * 100) / 100;
      return {
        userId: m.userId,
        userName: nameMap.get(m.userId) ?? null,
        roleType: m.roleType,
        costRate: m.costRate,
        assignedTasks: stat.assigned,
        openTasks: stat.open,
        overdueTasks: stat.overdue,
        doneTasks: stat.done,
        hours,
        laborCost,
      };
    });
    return { projectId, items };
  }

  /**
   * 人员负载：跨项目按人聚合 进行中(状态1)/待办(状态0) 任务量 + 参与项目数 + 累计工时。
   * 负载完全由实际任务分配推算，进行中任务 ≥ 5 视为过载。
   */
  async personnelLoad() {
    const now = new Date();
    const [tasks, hoursByUser] = await Promise.all([
      this.prisma.projectTask.findMany({
        where: { assigneeId: { not: null }, status: { in: [0, 1] } },
        select: { assigneeId: true, projectId: true, status: true, dueDate: true },
      }),
      this.prisma.projectTimelog.groupBy({ by: ["userId"], _sum: { hours: true } }),
    ]);

    const hoursMap = new Map(hoursByUser.map((h) => [h.userId, h._sum.hours ?? 0]));

    const byUser = new Map<
      number,
      {
        userId: number;
        projectIds: Set<number>;
        activeTasks: number;
        pendingTasks: number;
        overdueTasks: number;
      }
    >();
    for (const tk of tasks) {
      const uid = tk.assigneeId as number;
      const e =
        byUser.get(uid) ??
        { userId: uid, projectIds: new Set<number>(), activeTasks: 0, pendingTasks: 0, overdueTasks: 0 };
      e.projectIds.add(tk.projectId);
      if (tk.status === 1) e.activeTasks += 1;
      else e.pendingTasks += 1;
      if (tk.dueDate && tk.dueDate < now) e.overdueTasks += 1;
      byUser.set(uid, e);
    }

    // 收集涉及项目名 + 仅填了工时但暂无未完成任务的用户也纳入（负载为 0）
    const userIds = new Set<number>([...byUser.keys(), ...hoursMap.keys()]);
    const projectIds = Array.from(
      new Set(Array.from(byUser.values()).flatMap((e) => Array.from(e.projectIds))),
    );
    const [projects, nameMap] = await Promise.all([
      projectIds.length
        ? this.prisma.project.findMany({ where: { id: { in: projectIds } }, select: { id: true, name: true } })
        : Promise.resolve([] as { id: number; name: string }[]),
      this.userNameMap(Array.from(userIds)),
    ]);
    const projectNameMap = new Map(projects.map((p) => [p.id, p.name]));

    const items = Array.from(userIds).map((uid) => {
      const e = byUser.get(uid);
      const activeTasks = e?.activeTasks ?? 0;
      const pendingTasks = e?.pendingTasks ?? 0;
      const projectNames = e
        ? Array.from(e.projectIds)
            .map((pid) => projectNameMap.get(pid))
            .filter((n): n is string => !!n)
        : [];
      return {
        userId: uid,
        userName: nameMap.get(uid) ?? null,
        projectCount: e ? e.projectIds.size : 0,
        activeTasks,
        pendingTasks,
        overdueTasks: e?.overdueTasks ?? 0,
        totalHours: hoursMap.get(uid) ?? 0,
        projects: projectNames,
        overloaded: activeTasks >= 5,
      };
    });
    items.sort((a, b) => b.activeTasks - a.activeTasks || b.pendingTasks - a.pendingTasks);
    return { items };
  }
}
