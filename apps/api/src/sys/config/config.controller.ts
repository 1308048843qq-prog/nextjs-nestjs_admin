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
  @ApiOperation({ summary: "Get all configuration groups" })
  findAll() {
    return this.configService.findAll();
  }

  @Get("group/:code")
  @RequirePermissions("sys:config:list")
  @ApiOperation({ summary: "Get configuration group by group code" })
  findByCode(@Param("code") code: string) {
    return this.configService.findByCode(code);
  }

  @Put("group/:code")
  @RequirePermissions("sys:config:edit")
  @ApiOperation({ summary: "Update configuration values by group code" })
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
  @ApiOperation({ summary: "Refresh all config caches" })
  async refresh() {
    await this.systemConfig.refreshAll();
    return { refreshed: true };
  }
}
