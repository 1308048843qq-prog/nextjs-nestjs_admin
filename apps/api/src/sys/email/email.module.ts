import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { EmailService } from "./email.service";
import { EmailConsumer } from "./email.consumer";
import { EmailController } from "./email.controller";

/**
 * 邮件模块：注册 `sys_email` 队列，导出 EmailService 供 auth 等模块注入。
 * SystemConfigService 由 @Global ConfigModule 提供，无需在此 import。
 */
@Module({
  imports: [BullModule.registerQueue({ name: "sys_email" })],
  controllers: [EmailController],
  providers: [EmailService, EmailConsumer],
  exports: [EmailService],
})
export class EmailModule {}
