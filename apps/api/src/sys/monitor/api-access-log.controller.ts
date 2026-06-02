import {
  Controller,
  Get,
  Delete,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
} from "@nestjs/common";
import { ApiAccessLogService } from "./api-access-log.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../common/guards/permissions.guard";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from "@nestjs/swagger";

@ApiTags("sys/monitor/access-log")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("sys/monitor/access-log")
export class ApiAccessLogController {
  constructor(private service: ApiAccessLogService) {}

  @Get()
  @RequirePermissions("monitor:accesslog:list")
  @ApiOperation({ summary: "system.swagger.accessLog.findAll" })
  @ApiQuery({ name: "apiPath", required: false, type: String })
  @ApiQuery({ name: "method", required: false, type: String })
  @ApiQuery({ name: "success", required: false, type: Number })
  @ApiQuery({ name: "startTime", required: false, type: String })
  @ApiQuery({ name: "endTime", required: false, type: String })
  @ApiQuery({ name: "page", required: false, type: Number })
  @ApiQuery({ name: "pageSize", required: false, type: Number })
  findAll(
    @Query("apiPath") apiPath?: string,
    @Query("method") method?: string,
    @Query("success") success?: string,
    @Query("startTime") startTime?: string,
    @Query("endTime") endTime?: string,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    const s = success !== undefined && success !== "" ? Number(success) : undefined;
    return this.service.findAll({
      apiPath,
      method,
      success: s,
      startTime: startTime ? new Date(startTime) : undefined,
      endTime: endTime ? new Date(endTime) : undefined,
      page: Number(page) || 1,
      pageSize: Number(pageSize) || 10,
    });
  }

  @Get("stats")
  @RequirePermissions("monitor:accesslog:list")
  @ApiOperation({ summary: "system.swagger.accessLog.stats" })
  stats() {
    return this.service.stats();
  }

  @Delete("clean")
  @RequirePermissions("monitor:accesslog:delete")
  @ApiOperation({ summary: "system.swagger.accessLog.clean" })
  clean() {
    return this.service.clean();
  }

  @Delete(":id")
  @RequirePermissions("monitor:accesslog:delete")
  @ApiOperation({ summary: "system.swagger.accessLog.remove" })
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
