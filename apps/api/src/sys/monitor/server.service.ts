import { Injectable } from "@nestjs/common";
import * as os from "node:os";
import * as fs from "node:fs";

/** 服务器运行状态采集：CPU / 内存 / 磁盘 / 系统 / 进程。 */
@Injectable()
export class ServerService {
  async getInfo() {
    const cpus = os.cpus();
    const usage = await this.cpuUsage();

    const totalMem = os.totalmem();
    const freeMem = os.freemem();
    const usedMem = totalMem - freeMem;

    const mem = process.memoryUsage();

    return {
      cpu: {
        model: cpus[0]?.model?.trim() ?? "Unknown",
        cores: cpus.length,
        usage,
      },
      memory: {
        total: totalMem,
        used: usedMem,
        free: freeMem,
        usagePercent:
          totalMem > 0 ? Number(((usedMem / totalMem) * 100).toFixed(2)) : 0,
      },
      disk: this.diskInfo(),
      sys: {
        platform: process.platform,
        release: os.release(),
        arch: process.arch,
        hostname: os.hostname(),
        nodeVersion: process.version,
      },
      process: {
        pid: process.pid,
        uptime: process.uptime(),
        rss: mem.rss,
        heapUsed: mem.heapUsed,
      },
      loadAvg: os.loadavg(),
    };
  }

  /** 采样两次 CPU ticks（间隔 ~100ms），按 idle/total 差值计算占用率。 */
  private async cpuUsage(): Promise<number> {
    const start = this.cpuTimes();
    await new Promise((r) => setTimeout(r, 100));
    const end = this.cpuTimes();
    const idleDiff = end.idle - start.idle;
    const totalDiff = end.total - start.total;
    if (totalDiff <= 0) return 0;
    return Number((100 - (idleDiff / totalDiff) * 100).toFixed(2));
  }

  private cpuTimes(): { idle: number; total: number } {
    const cpus = os.cpus();
    let idle = 0;
    let total = 0;
    for (const cpu of cpus) {
      const t = cpu.times;
      idle += t.idle;
      total += t.user + t.nice + t.sys + t.idle + t.irq;
    }
    return { idle, total };
  }

  /** 读取根分区磁盘占用；不支持的平台返回 null。 */
  private diskInfo() {
    try {
      const path = process.platform === "win32" ? "C:\\" : "/";
      const stat = fs.statfsSync(path);
      const total = stat.blocks * stat.bsize;
      const free = stat.bfree * stat.bsize;
      const used = total - free;
      return {
        total,
        used,
        free,
        usagePercent:
          total > 0 ? Number(((used / total) * 100).toFixed(2)) : 0,
      };
    } catch {
      return null;
    }
  }
}
