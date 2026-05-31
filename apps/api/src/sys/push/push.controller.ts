import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { PushService } from "./push.service";
import { PushTestDto } from "./dto/push-test.dto";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../common/guards/permissions.guard";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("sys/push")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("sys/push")
export class PushController {
  constructor(private readonly pushService: PushService) {}

  @Post("test")
  @RequirePermissions("sys:push:test")
  @ApiOperation({ summary: "发送测试推送（钉钉/飞书/企业微信）" })
  async test(@Body() dto: PushTestDto) {
    return this.pushService.test(dto.message);
  }
}
