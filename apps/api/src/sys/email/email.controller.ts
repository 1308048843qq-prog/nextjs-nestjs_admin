import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { EmailService } from "./email.service";
import { EmailTestDto } from "./dto/email-test.dto";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../common/guards/permissions.guard";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("sys/email")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("sys/email")
export class EmailController {
  constructor(private readonly emailService: EmailService) {}

  @Post("test")
  @RequirePermissions("sys:email:test")
  @ApiOperation({ summary: "发送测试邮件（校验 SMTP 配置）" })
  async test(@Body() dto: EmailTestDto) {
    return this.emailService.test(dto.to);
  }
}
