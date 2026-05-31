import {
  Controller,
  Get,
  Delete,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
} from "@nestjs/common";
import { OperLogService } from "./operlog.service";
import { LoginLogService } from "./loginlog.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../common/guards/permissions.guard";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from "@nestjs/swagger";

@ApiTags("monitor/log")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("monitor/log")
export class LogController {
  constructor(
    private operLogService: OperLogService,
    private loginLogService: LoginLogService,
  ) {}

  // ================= 登录日志 =================

  @Get("loginlog")
  @RequirePermissions("monitor:loginlog:list")
  @ApiOperation({ summary: "List login logs" })
  @ApiQuery({ name: "username", required: false, type: String })
  @ApiQuery({ name: "ipaddr", required: false, type: String })
  @ApiQuery({ name: "status", required: false, type: Number })
  @ApiQuery({ name: "page", required: false, type: Number })
  @ApiQuery({ name: "pageSize", required: false, type: Number })
  findLoginLogs(
    @Query("username") username?: string,
    @Query("ipaddr") ipaddr?: string,
    @Query("status") status?: string,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    const statusNum = status !== undefined ? parseInt(status, 10) : undefined;
    const pageNum = page ? parseInt(page, 10) : 1;
    const pageSizeNum = pageSize ? parseInt(pageSize, 10) : 10;
    return this.loginLogService.findAll(username, ipaddr, statusNum, pageNum, pageSizeNum);
  }

  @Delete("loginlog/clean")
  @RequirePermissions("monitor:loginlog:delete")
  @ApiOperation({ summary: "Clean all login logs" })
  cleanLoginLogs() {
    return this.loginLogService.clean();
  }

  @Delete("loginlog/:id")
  @RequirePermissions("monitor:loginlog:delete")
  @ApiOperation({ summary: "Delete login log by ID" })
  removeLoginLog(@Param("id", ParseIntPipe) id: number) {
    return this.loginLogService.remove(id);
  }

  // ================= 操作日志 =================

  @Get("operlog")
  @RequirePermissions("monitor:operlog:list")
  @ApiOperation({ summary: "List operation logs" })
  @ApiQuery({ name: "title", required: false, type: String })
  @ApiQuery({ name: "operName", required: false, type: String })
  @ApiQuery({ name: "status", required: false, type: Number })
  @ApiQuery({ name: "page", required: false, type: Number })
  @ApiQuery({ name: "pageSize", required: false, type: Number })
  findOperLogs(
    @Query("title") title?: string,
    @Query("operName") operName?: string,
    @Query("status") status?: string,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    const statusNum = status !== undefined ? parseInt(status, 10) : undefined;
    const pageNum = page ? parseInt(page, 10) : 1;
    const pageSizeNum = pageSize ? parseInt(pageSize, 10) : 10;
    return this.operLogService.findAll(title, operName, statusNum, pageNum, pageSizeNum);
  }

  @Delete("operlog/clean")
  @RequirePermissions("monitor:operlog:delete")
  @ApiOperation({ summary: "Clean all operation logs" })
  cleanOperLogs() {
    return this.operLogService.clean();
  }

  @Delete("operlog/:id")
  @RequirePermissions("monitor:operlog:delete")
  @ApiOperation({ summary: "Delete operation log by ID" })
  removeOperLog(@Param("id", ParseIntPipe) id: number) {
    return this.operLogService.remove(id);
  }
}
