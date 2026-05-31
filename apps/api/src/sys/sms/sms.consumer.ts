import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { SmsService } from "./sms.service";
import type { SmsSendInput } from "./sms.types";

/**
 * 短信队列消费者。投递交给 SmsService.dispatch（内部已落库审计）；
 * 发送失败抛错由 BullMQ 按 attempts 重试。
 */
@Processor("sys_sms")
@Injectable()
export class SmsConsumer extends WorkerHost {
  private readonly logger = new Logger("SmsConsumer");

  constructor(private readonly smsService: SmsService) {
    super();
  }

  async process(job: Job<SmsSendInput>): Promise<void> {
    const result = await this.smsService.dispatch(job.data);
    if (!result.success) {
      this.logger.error(
        `短信发送失败（将重试）to=${job.data.phone}: ${result.message}`,
      );
      throw new Error(result.message || "短信发送失败");
    }
  }
}
