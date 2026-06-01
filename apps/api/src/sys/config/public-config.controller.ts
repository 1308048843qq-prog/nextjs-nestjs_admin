import { Controller, Get } from "@nestjs/common";
import { ApiTags, ApiOperation } from "@nestjs/swagger";
import { SystemConfigService } from "./system-config.service";
import { NoEncryptResponse } from "../../common/decorators/encrypt.decorator";

/**
 * 公开配置端点（无需登录，故不挂 JwtAuthGuard）。供登录页/注册页读取
 * 站点品牌、水印、验证码开关、注册开关、密码规则等非密文配置。
 */
@ApiTags("sys/config")
@NoEncryptResponse()
@Controller("sys/config")
export class PublicConfigController {
  constructor(private readonly systemConfig: SystemConfigService) {}

  @Get("public")
  @ApiOperation({ summary: "Get public (unauthenticated) system config" })
  getPublic() {
    return this.systemConfig.getPublicConfig();
  }
}
