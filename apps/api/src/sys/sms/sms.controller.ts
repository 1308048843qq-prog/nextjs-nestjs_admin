import {
  Body,
  Controller,
  Get,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { SmsService } from "./sms.service";
import { SmsTestDto } from "./dto/sms-test.dto";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../common/guards/permissions.guard";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("sys/sms")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("sys/sms")
export class SmsController {
  constructor(private readonly smsService: SmsService) {}

  @Post("test")
  @RequirePermissions("sys:sms:test")
  @ApiOperation({ summary: "发送测试短信（校验短信通道）" })
  async test(@Body() dto: SmsTestDto) {
    return this.smsService.test(dto.phone);
  }

  @Get("logs")
  @RequirePermissions("sys:sms:log")
  @ApiOperation({ summary: "短信发送记录" })
  async logs(
    @Query("phone") phone?: string,
    @Query("status") status?: string,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.smsService.findLogs({
      phone,
      status: status !== undefined ? Number(status) : undefined,
      page: page ? Number(page) : undefined,
      pageSize: pageSize ? Number(pageSize) : undefined,
    });
  }
}
