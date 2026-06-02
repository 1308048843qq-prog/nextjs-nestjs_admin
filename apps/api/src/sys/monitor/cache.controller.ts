import { Controller, Get, Delete, Query, UseGuards } from "@nestjs/common";
import { CacheService } from "./cache.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../common/guards/permissions.guard";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("sys/monitor/cache")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("sys/monitor/cache")
export class CacheController {
  constructor(private cacheService: CacheService) {}

  @Get()
  @RequirePermissions("monitor:server:list")
  @ApiOperation({ summary: "system.swagger.cache.getInfo" })
  getInfo() {
    return this.cacheService.getInfo();
  }

  @Get("keys")
  @RequirePermissions("monitor:server:list")
  @ApiOperation({ summary: "system.swagger.cache.getKeys" })
  getKeys(@Query("pattern") pattern?: string) {
    if (pattern && pattern.trim()) {
      return this.cacheService.getKeysByPattern(pattern);
    }
    return this.cacheService.getKeys();
  }

  @Get("value")
  @RequirePermissions("monitor:server:list")
  @ApiOperation({ summary: "system.swagger.cache.getValue" })
  getValue(@Query("key") key: string) {
    return this.cacheService.getValue(key);
  }

  @Delete()
  @RequirePermissions("monitor:server:edit")
  @ApiOperation({ summary: "system.swagger.cache.deleteCache" })
  deleteCache(@Query("key") key?: string) {
    return this.cacheService.deleteCache(key || "");
  }
}
