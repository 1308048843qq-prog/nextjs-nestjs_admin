import { Injectable, Logger } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class SampleTasks {
  private readonly logger = new Logger("SampleTasks");

  constructor(private readonly prisma: PrismaService) {}

  async noParams() {
    this.logger.log("Executing sample task [noParams] successfully.");
    return "Success (No params)";
  }

  async withParams(param: string) {
    this.logger.log(`Executing sample task [withParams] with param: ${param}`);
    return `Success (Param: ${param})`;
  }

  // 100% 真实执行、清理过期定时任务执行日志的高阶运维任务
  async cleanJobLogs(daysStr: string) {
    const days = parseInt(daysStr, 10) || 7;
    const dateLimit = new Date();
    dateLimit.setDate(dateLimit.getDate() - days);

    this.logger.log(`Executing task [cleanJobLogs]. Older than ${days} days...`);

    const result = await this.prisma.sysJobLog.deleteMany({
      where: {
        startTime: {
          lt: dateLimit,
        },
      },
    });

    this.logger.log(`Completed task [cleanJobLogs]. Deleted ${result.count} job logs.`);
    return `Deleted ${result.count} expired job logs older than ${days} days`;
  }
}
