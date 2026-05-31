import {
  Injectable,
  OnModuleInit,
  NotFoundException,
  BadRequestException,
  Logger,
} from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { CronJob } from "cron";
import { PrismaService } from "../../prisma/prisma.service";
import { CreateJobDto } from "./dto/create-job.dto";
import { UpdateJobDto } from "./dto/update-job.dto";

@Injectable()
export class JobService implements OnModuleInit {
  private readonly logger = new Logger("JobService");

  constructor(
    private prisma: PrismaService,
    @InjectQueue("sys_job") private readonly jobQueue: Queue,
  ) {}

  // 模块初始化时加载数据库中所有状态为正常的定时任务到 BullMQ 中
  async onModuleInit() {
    this.logger.log("Initializing dynamic jobs in BullMQ...");
    
    // 1. 清空旧的所有可重复任务，防止数据库状态与 Redis 缓存失联
    try {
      const repeatableJobs = await this.jobQueue.getRepeatableJobs();
      for (const rJob of repeatableJobs) {
        await this.jobQueue.removeRepeatableByKey(rJob.key);
      }
    } catch (err: any) {
      this.logger.error("Failed to clean repeatable jobs in Redis:", err.message);
    }

    // 2. 将状态正常的任务重新载入
    const jobs = await this.prisma.sysJob.findMany({
      where: { status: 1 },
    });

    for (const job of jobs) {
      try {
        await this.addBullJob(job);
      } catch (err: any) {
        this.logger.error(`Failed to register job [${job.jobName}] to BullMQ:`, err.message);
      }
    }
    this.logger.log(`Initialized ${jobs.length} jobs in BullMQ successfully.`);
  }

  async findAll(filters?: { name?: string; jobGroup?: string; status?: number; page?: number; pageSize?: number }) {
    const where: any = {};
    if (filters?.name) {
      where.jobName = { contains: filters.name };
    }
    if (filters?.jobGroup) {
      where.jobGroup = filters.jobGroup;
    }
    if (filters?.status !== undefined) {
      where.status = filters.status;
    }

    const page = filters?.page || 1;
    const pageSize = filters?.pageSize || 10;
    const skip = (page - 1) * pageSize;

    const [items, total] = await Promise.all([
      this.prisma.sysJob.findMany({ where, skip, take: pageSize, orderBy: { id: "asc" } }),
      this.prisma.sysJob.count({ where }),
    ]);
    return { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
  }

  async findOne(id: number) {
    const job = await this.prisma.sysJob.findUnique({ where: { id } });
    if (!job) throw new NotFoundException("Job not found");
    return job;
  }

  async create(dto: CreateJobDto) {
    const job = await this.prisma.sysJob.create({ data: dto });
    if (job.status === 1) {
      await this.addBullJob(job);
    }
    return job;
  }

  async update(id: number, dto: UpdateJobDto) {
    const oldJob = await this.findOne(id);
    await this.removeBullJob(oldJob.id);

    const updatedJob = await this.prisma.sysJob.update({
      where: { id },
      data: dto,
    });

    if (updatedJob.status === 1) {
      await this.addBullJob(updatedJob);
    }
    return updatedJob;
  }

  async remove(id: number) {
    const job = await this.findOne(id);
    await this.removeBullJob(job.id);
    return this.prisma.sysJob.delete({ where: { id } });
  }

  async changeStatus(id: number, status: number) {
    const job = await this.findOne(id);
    if (job.status === status) return job;

    const updatedJob = await this.prisma.sysJob.update({
      where: { id },
      data: { status },
    });

    if (status === 1) {
      await this.addBullJob(updatedJob);
    } else {
      await this.removeBullJob(updatedJob.id);
    }

    return updatedJob;
  }

  // 立即执行一次：分发到队列进行异步消费并审计日志，绝不阻塞应用进程
  async runOnce(id: number) {
    const job = await this.findOne(id);
    await this.jobQueue.add(
      `sys_job_once_${job.id}_${Date.now()}`,
      { jobId: job.id, invokeTarget: job.invokeTarget },
      {
        removeOnComplete: true,
        removeOnFail: true,
      }
    );
    return { success: true };
  }

  // === 定时任务统计 ===

  async getStats() {
    // 1. 总体成功/失败计数
    const [successCount, failCount] = await Promise.all([
      this.prisma.sysJobLog.count({ where: { status: 0 } }),
      this.prisma.sysJobLog.count({ where: { status: 1 } }),
    ])

    // 2. 最近 7 天每日执行趋势
    const now = new Date()
    const days: string[] = []
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now)
      d.setDate(d.getDate() - i)
      days.push(d.toISOString().slice(0, 10))
    }

    const startDate = new Date(days[0] + "T00:00:00.000Z")
    const endDate = new Date(days[6] + "T23:59:59.999Z")

    const logs = await this.prisma.sysJobLog.findMany({
      where: {
        startTime: { gte: startDate, lte: endDate },
      },
      select: { startTime: true, status: true },
    })

    const dailyMap: Record<string, { success: number; fail: number }> = {}
    for (const d of days) {
      dailyMap[d] = { success: 0, fail: 0 }
    }
    for (const log of logs) {
      const key = log.startTime.toISOString().slice(0, 10)
      if (dailyMap[key]) {
        if (log.status === 0) dailyMap[key].success++
        else dailyMap[key].fail++
      }
    }

    const dailyTrend = days.map((date) => ({
      date,
      success: dailyMap[date].success,
      fail: dailyMap[date].fail,
    }))

    return {
      total: successCount + failCount,
      successCount,
      failCount,
      dailyTrend,
    }
  }

  // === 定时任务日志 ===

  async findJobLogs(
    jobName?: string,
    status?: number,
    page = 1,
    pageSize = 10,
  ) {
    const where: any = {};
    if (jobName) {
      where.jobName = { contains: jobName };
    }
    if (status !== undefined) {
      where.status = status;
    }

    const skip = (page - 1) * pageSize;
    const [items, total] = await Promise.all([
      this.prisma.sysJobLog.findMany({
        where,
        orderBy: { startTime: "desc" },
        skip,
        take: pageSize,
      }),
      this.prisma.sysJobLog.count({ where }),
    ]);

    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async cleanJobLogs() {
    await this.prisma.sysJobLog.deleteMany();
    return { success: true };
  }

  async removeJobLog(id: number) {
    await this.prisma.sysJobLog.delete({ where: { id } });
    return { success: true };
  }

  // === BullMQ 底层注册/卸载逻辑 ===

  private async addBullJob(job: any) {
    // 采用 node-cron 相同校验机制提前防御 Cron 格式错误
    try {
      new CronJob(job.cronExpression, () => {});
    } catch {
      throw new BadRequestException(`Invalid cron expression: ${job.cronExpression}`);
    }

    const jobId = `sys_job_${job.id}`;
    
    // 注入 Redis BullMQ 重复排程任务
    await this.jobQueue.add(
      jobId,
      { jobId: job.id, invokeTarget: job.invokeTarget },
      {
        repeat: {
          pattern: job.cronExpression,
        },
        jobId, // 绑定相同 ID 实现去重与防多发
        removeOnComplete: true,
        removeOnFail: true,
      }
    );
    this.logger.log(`Job [${job.jobName}] mapped to BullMQ repeatable queue.`);
  }

  private async removeBullJob(jobId: number) {
    try {
      const repeatableJobs = await this.jobQueue.getRepeatableJobs();
      const target = repeatableJobs.find((rj) => rj.id === `sys_job_${jobId}`);
      if (target) {
        await this.jobQueue.removeRepeatableByKey(target.key);
        this.logger.log(`Stopped and removed repeat job key: ${target.key}`);
      }
    } catch (err: any) {
      this.logger.warn(`Error removing job ${jobId} from BullMQ:`, err.message);
    }
  }
}
