import { Module } from "@nestjs/common";
import { WechatService } from "./wechat.service";
import { WechatController } from "./wechat.controller";

/**
 * 微信模块：公众号 access_token + 菜单发布。
 * SystemConfigService / RedisService 由全局模块提供。
 */
@Module({
  controllers: [WechatController],
  providers: [WechatService],
  exports: [WechatService],
})
export class WechatModule {}
