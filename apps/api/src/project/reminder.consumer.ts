import { Processor, WorkerHost, InjectQueue } from "@nestjs/bullmq";
import { Injectable, Logger, OnModuleInit, BadRequestException } from "@nestjs/common";
import { Job, Queue } from "bullmq";
import { CronJob } from "cron";
import { ProjectReminderService } from "./reminder.service";

// 每天 09:00 扫描一次到期/延期任务
const REMINDER_CRON = "0 9 * * *";
const REMINDER_JOB_NAME = "project_due_reminder";

/**
 * 任务到期/延期提醒的 BullMQ 消费者 + 排程注册。
 * 初始化时清洗旧的可重复任务，再用 CronJob 预校验表达式后注册可重复任务，
 * 符合 AGENTS 规范（分布式队列、禁止单机定时器、Cron 预校验）。
 */
@Processor("project_reminder")
@Injectable()
export class ProjectReminderConsumer extends WorkerHost implements OnModuleInit {
  private readonly logger = new Logger("ProjectReminderConsumer");

  constructor(
    @InjectQueue("project_reminder") private readonly queue: Queue,
    private readonly reminderService: ProjectReminderService,
  ) {
    super();
  }

  async onModuleInit() {
    // 1. 清洗旧的可重复任务，避免与 Redis 缓存失联导致重复注册
    try {
      const repeatables = await this.queue.getRepeatableJobs();
      for (const r of repeatables) {
        await this.queue.removeRepeatableByKey(r.key);
      }
    } catch (err) {
      this.logger.error("Failed to clean repeatable reminder jobs:", (err as Error).message);
    }

    // 2. Cron 表达式预校验（非法则抛出，避免静默失败）
    try {
      new CronJob(REMINDER_CRON, () => {});
    } catch {
      throw new BadRequestException(`非法的提醒 Cron 表达式：${REMINDER_CRON}`);
    }

    // 3. 注册可重复任务
    await this.queue.add(
      REMINDER_JOB_NAME,
      {},
      { repeat: { pattern: REMINDER_CRON }, removeOnComplete: true, removeOnFail: true },
    );
    this.logger.log(`Registered repeatable reminder job [${REMINDER_CRON}].`);
  }

  async process(_job: Job): Promise<{ scanned: number; notified: number }> {
    return this.reminderService.scanAndNotify();
  }
}
