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
    // 1. 获取基本计数和平均值
    const [totalCount, successCount, avgResult] = await Promise.all([
      this.prisma.sysApiAccessLog.count(),
      this.prisma.sysApiAccessLog.count({ where: { success: 1 } }),
      this.prisma.sysApiAccessLog.aggregate({ _avg: { costTime: true } }),
    ]);

    // 2. 利用 Prisma 官方支持的 groupBy 安全进行分组，自动处理驼峰列名和模式隔离，防范 SQL 注入和大小写错误
    const methodStatsRaw = await this.prisma.sysApiAccessLog.groupBy({
      by: ["method"],
      _count: {
        _all: true,
      },
      orderBy: {
        _count: {
          method: "desc",
        },
      },
    });

    const topPathsRaw = await this.prisma.sysApiAccessLog.groupBy({
      by: ["apiPath"],
      _count: {
        _all: true,
      },
      orderBy: {
        _count: {
          apiPath: "desc",
        },
      },
      take: 10,
    });

    // 3. 每日趋势中，因为涉及日期格式化转换，使用兼容大小写表名和列名的安全原生 SQL
    const dailyStatsRaw = await this.prisma.$queryRawUnsafe<{ date: string; count: number }[]>(
      `SELECT TO_CHAR("startTime"::date, 'YYYY-MM-DD') as date, COUNT(*)::int as count FROM "monitor"."SysApiAccessLog" WHERE "startTime" >= NOW() - INTERVAL '7 days' GROUP BY "startTime"::date ORDER BY date`
    );

    // 4. 将提取的数据映射和排序为前端需要的格式
    const methodDistribution = methodStatsRaw
      .map((item) => ({
        name: item.method || "UNKNOWN",
        value: Number(item._count._all),
      }))
      .sort((a, b) => b.value - a.value);

    const topPaths = topPathsRaw
      .map((item) => ({
        name: item.apiPath || "UNKNOWN",
        value: Number(item._count._all),
      }))
      .sort((a, b) => b.value - a.value);

    const dailyTrend = dailyStatsRaw.map((item) => ({
      date: item.date,
      count: Number(item.count),
    }));

    return {
      totalCount,
      successCount,
      failCount: totalCount - successCount,
      successRate: totalCount > 0 ? Number(((successCount / totalCount) * 100).toFixed(2)) : 0,
      avgCostTime: Number(avgResult._avg.costTime || 0),
      methodDistribution,
      topPaths,
      dailyTrend,
    };
  }
}
