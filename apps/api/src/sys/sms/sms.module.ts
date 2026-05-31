import { Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { SmsService } from "./sms.service";
import { SmsConsumer } from "./sms.consumer";
import { SmsController } from "./sms.controller";

/**
 * 短信模块：注册 `sys_sms` 队列，导出 SmsService 供 auth 等模块注入。
 * PrismaService / SystemConfigService 由全局模块提供，无需在此 import。
 */
@Module({
  imports: [BullModule.registerQueue({ name: "sys_sms" })],
  controllers: [SmsController],
  providers: [SmsService, SmsConsumer],
  exports: [SmsService],
})
export class SmsModule {}
