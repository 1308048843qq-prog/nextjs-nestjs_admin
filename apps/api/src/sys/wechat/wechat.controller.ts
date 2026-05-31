import { Controller, Post, UseGuards } from "@nestjs/common";
import { WechatService } from "./wechat.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../common/guards/permissions.guard";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("sys/wechat")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("sys/wechat")
export class WechatController {
  constructor(private readonly wechatService: WechatService) {}

  @Post("menu/publish")
  @RequirePermissions("sys:wechat:menu")
  @ApiOperation({ summary: "发布公众号自定义菜单" })
  async publishMenu() {
    return this.wechatService.publishMenu();
  }
}
