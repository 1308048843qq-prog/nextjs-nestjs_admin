import { Injectable } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class ApiAccessLogService {
  constructor(private prisma: PrismaService) {}

  async findAll(filters?: {
    apiPath?: string;
    method?: string;
    success?: number;
    startTime?: Date;
    endTime?: Date;
    page?: number;
    pageSize?: number;
  }) {
    const where: any = {};
    if (filters?.apiPath) {
      where.apiPath = { contains: filters.apiPath };
    }
    if (filters?.method) {
      where.method = filters.method;
    }
    if (filters?.success !== undefined) {
      where.success = filters.success;
    }
    if (filters?.startTime || filters?.endTime) {
      where.startTime = {};
      if (filters.startTime) where.startTime.gte = filters.startTime;
      if (filters.endTime) where.startTime.lte = filters.endTime;
    }

    const page = filters?.page || 1;
    const pageSize = filters?.pageSize || 10;
    const skip = (page - 1) * pageSize;
    const [list, total] = await Promise.all([
      this.prisma.sysApiAccessLog.findMany({
        where,
        orderBy: { startTime: "desc" },
        skip,
        take: pageSize,
      }),
      this.prisma.sysApiAccessLog.count({ where }),
    ]);

    return {
      items: list,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async remove(id: number) {
    return this.prisma.sysApiAccessLog.delete({ where: { id } });
  }

  async clean() {
    await this.prisma.sysApiAccessLog.deleteMany();
    return { success: true };
  }

  /** 获取统计摘要：总请求数、成功率、平均耗时 + 图表数据 */
  async stats() {
    const [totalCount, successCount, avgResult, methodStats, topPaths, dailyStats] = await Promise.all([
      this.prisma.sysApiAccessLog.count(),
      this.prisma.sysApiAccessLog.count({ where: { success: 1 } }),
      this.prisma.sysApiAccessLog.aggregate({ _avg: { costTime: true } }),
      // 按请求方式分组统计
      this.prisma.$queryRawUnsafe<{ method: string; count: number }[]>(
        `SELECT method, COUNT(*)::int as count FROM monitor.sys_api_access_log GROUP BY method ORDER BY count DESC`
      ),
      // Top 10 路径
      this.prisma.$queryRawUnsafe<{ api_path: string; count: number }[]>(
        `SELECT api_path, COUNT(*)::int as count FROM monitor.sys_api_access_log GROUP BY api_path ORDER BY count DESC LIMIT 10`
      ),
      // 最近 7 天每日趋势
      this.prisma.$queryRawUnsafe<{ date: string; count: number }[]>(
        `SELECT TO_CHAR(start_time::date, 'YYYY-MM-DD') as date, COUNT(*)::int as count FROM monitor.sys_api_access_log WHERE start_time >= NOW() - INTERVAL '7 days' GROUP BY start_time::date ORDER BY date`
      ),
    ]);

    return {
      totalCount,
      successCount,
      failCount: totalCount - successCount,
      successRate: totalCount > 0 ? Number(((successCount / totalCount) * 100).toFixed(2)) : 0,
      avgCostTime: Number(avgResult._avg.costTime || 0),
      // 图表数据
      methodDistribution: methodStats.map(m => ({ name: m.method, value: Number(m.count) })),
      topPaths: topPaths.map(p => ({ name: p.api_path, value: Number(p.count) })),
      dailyTrend: dailyStats.map(d => ({ date: d.date, count: Number(d.count) })),
    };
  }
}
