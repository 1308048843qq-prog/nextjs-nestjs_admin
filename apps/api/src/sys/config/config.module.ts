import { Global, Module } from "@nestjs/common";
import { ConfigService } from "./config.service";
import { ConfigController } from "./config.controller";
import { PublicConfigController } from "./public-config.controller";
import { SystemConfigService } from "./system-config.service";
import { PasswordPolicyService } from "./password-policy.service";

/**
 * @Global：SystemConfigService 作为全局配置帮助类，供 auth / email / sms /
 * user 等模块直接注入，无需逐一 import（避免循环依赖）。
 * PasswordPolicyService 同样全局暴露，供注册 / 改密 / 用户管理共享密码策略。
 */
@Global()
@Module({
  controllers: [ConfigController, PublicConfigController],
  providers: [ConfigService, SystemConfigService, PasswordPolicyService],
  exports: [ConfigService, SystemConfigService, PasswordPolicyService],
})
export class ConfigModule {}
