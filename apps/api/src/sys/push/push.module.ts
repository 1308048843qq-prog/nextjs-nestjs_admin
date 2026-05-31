import { Module } from "@nestjs/common";
import { PushService } from "./push.service";
import { PushController } from "./push.controller";

/** 推送模块：Webhook 消息推送。SystemConfigService 由全局 ConfigModule 提供。 */
@Module({
  controllers: [PushController],
  providers: [PushService],
  exports: [PushService],
})
export class PushModule {}
