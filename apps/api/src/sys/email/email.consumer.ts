import { Processor, WorkerHost } from "@nestjs/bullmq";
import { Injectable, Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { EmailService, type MailPayload } from "./email.service";
import { RequestContext } from "../../common/context/request-context";

/**
 * 邮件队列消费者。实际投递交给 EmailService.sendNow；
 * 抛错时由 BullMQ 按 attempts 重试。
 */
@Processor("sys_email")
@Injectable()
export class EmailConsumer extends WorkerHost {
  private readonly logger = new Logger("EmailConsumer");

  constructor(private readonly emailService: EmailService) {
    super();
  }

  async process(job: Job<MailPayload>): Promise<void> {
    const { to, subject, html, tenantId = 0, userId = 0 } = job.data;
    const context = {
      userId,
      deptId: 0,
      tenantId,
      dataScope: 1,
      authorizedDeptIds: [],
      isSuperAdmin: false,
    };

    await RequestContext.run(context, async () => {
      try {
        await this.emailService.sendNow({ to, subject, html });
      } catch (err) {
        this.logger.error(
          `邮件发送失败（将重试）to=${to} subject=${subject}: ${(err as Error).message}`,
        );
        throw err;
      }
    });
  }
}
