import {
  Controller,
  Get,
  Put,
  Post,
  Body,
  Param,
  UseGuards,
} from "@nestjs/common";
import { ConfigService } from "./config.service";
import { SystemConfigService } from "./system-config.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../common/guards/permissions.guard";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { EncryptResponse } from "../../common/decorators/encrypt.decorator";

@ApiTags("sys/config")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@EncryptResponse()
@Controller("sys/config")
export class ConfigController {
  constructor(
    private configService: ConfigService,
    private systemConfig: SystemConfigService,
  ) {}

  @Get()
  @RequirePermissions("sys:config:list")
  @ApiOperation({ summary: "获取所有配置组列表（分页/筛选）" })
  findAll() {
    return this.configService.findAll();
  }

  @Get("group/:code")
  @RequirePermissions("sys:config:list")
  @ApiOperation({ summary: "根据配置组编码获取其内部的详细配置" })
  findByCode(@Param("code") code: string) {
    return this.configService.findByCode(code);
  }

  @Put("group/:code")
  @RequirePermissions("sys:config:edit")
  @ApiOperation({ summary: "根据配置组编码批量更新配置参数与值" })
  updateByCode(
    @Param("code") code: string,
    @Body()
    body: {
      configValues: any;
      groupName?: string;
      remark?: string;
      status?: number;
      sort?: number;
    },
  ) {
    return this.configService.updateByCode(
      code,
      body.configValues,
      body.groupName,
      body.remark,
      body.status,
      body.sort,
    );
  }

  @Post("refresh")
  @RequirePermissions("sys:config:refresh")
  @ApiOperation({ summary: "清除并重新刷新所有系统配置缓存（同步至 Redis）" })
  async refresh() {
    await this.systemConfig.refreshAll();
    return { refreshed: true };
  }
}
