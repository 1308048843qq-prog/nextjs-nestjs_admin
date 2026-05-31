import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { SessionService } from "../sys/monitor/session.service";
import { execSync } from "node:child_process";
import { join } from "node:path";

@Injectable()
export class DashboardService {
  constructor(
    private prisma: PrismaService,
    private sessionService: SessionService,
  ) {}

  async getStats() {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    // 近 7 天窗口的起点（含今天，共 7 个自然日）
    const weekStart = new Date(startOfToday);
    weekStart.setDate(weekStart.getDate() - 6);

    const [totalUsers, totalRoles, totalDepts] = await Promise.all([
      this.prisma.sysUser.count(),
      this.prisma.sysRole.count(),
      this.prisma.sysDept.count(),
    ]);

    const todayOperLogCount = await this.prisma.sysOperLog.count({
      where: { operTime: { gte: startOfToday } },
    });

    const onlineCount = (await this.sessionService.list()).length;

    const recentLogins = await this.prisma.sysLoginLog.findMany({
      orderBy: { loginTime: "desc" },
      take: 5,
    });

    const loginRows = await this.prisma.sysLoginLog.findMany({
      where: { loginTime: { gte: weekStart } },
      select: { loginTime: true },
    });

    // 预填充近 7 天的桶（含 0 值的日期），再把命中行计入对应日期
    const counts = new Map<string, number>();
    const loginTrend: { date: string; count: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(startOfToday);
      d.setDate(d.getDate() - i);
      const key = this.formatDate(d);
      counts.set(key, 0);
      loginTrend.push({ date: key, count: 0 });
    }
    for (const row of loginRows) {
      const key = this.formatDate(row.loginTime);
      if (counts.has(key)) {
        counts.set(key, (counts.get(key) ?? 0) + 1);
      }
    }
    for (const bucket of loginTrend) {
      bucket.count = counts.get(bucket.date) ?? 0;
    }

    return {
      totalUsers,
      totalRoles,
      totalDepts,
      todayOperLogCount,
      onlineCount,
      recentLogins,
      loginTrend,
    };
  }

  private formatDate(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  /** 从 git log 动态获取更新日志 */
  getChangelog() {
    try {
      // 项目根目录（apps/api 上两层）
      const rootDir = join(process.cwd(), "..", "..");
      const raw = execSync(
        'git log --pretty=format:"%H|%s|%ai" --no-merges -30',
        { cwd: rootDir, encoding: "utf-8", timeout: 5000 }
      );

      const commits = raw
        .split("\n")
        .filter(Boolean)
        .map((line) => {
          const [hash, subject, dateStr] = line.split("|");
          return {
            hash: hash?.trim().slice(0, 7),
            message: subject?.trim() || "",
            date: dateStr?.trim().slice(0, 10) || "",
          };
        });

      // 按日期分组
      const grouped: Record<string, { date: string; version: string; changes: string[] }> = {};
      for (const c of commits) {
        if (!grouped[c.date]) {
          grouped[c.date] = { date: c.date, version: c.hash, changes: [] };
        }
        grouped[c.date].changes.push(c.message);
      }

      return Object.values(grouped).slice(0, 10);
    } catch {
      // git 不可用时返回空数组
      return [];
    }
  }
}
