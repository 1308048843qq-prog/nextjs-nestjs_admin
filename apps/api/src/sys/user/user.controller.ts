import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
  Res,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
} from "@nestjs/common";
import { FastifyReply } from "fastify";
import { FastifyFileInterceptor } from "../../common/interceptors/fastify-file.interceptor";
import { UserService } from "./user.service";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../common/guards/permissions.guard";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { type MulterFile } from "../../storage/storage.service";

@ApiTags("sys/user")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("sys/user")
export class UserController {
  constructor(private userService: UserService) {}

  @Get()
  @RequirePermissions("sys:user:list")
  @ApiOperation({ summary: "List users" })
  findAll(
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
    @Query("username") username?: string,
    @Query("nickname") nickname?: string,
    @Query("phone") phone?: string,
    @Query("status") status?: string,
    @Query("deptId") deptId?: string,
    @Query("beginTime") beginTime?: string,
    @Query("endTime") endTime?: string,
  ) {
    return this.userService.findAll(
      Number(page) || 1,
      Number(pageSize) || 10,
      {
        username,
        nickname,
        phone,
        status: status !== undefined ? Number(status) : undefined,
        deptId: deptId !== undefined ? Number(deptId) : undefined,
        beginTime,
        endTime,
      },
    );
  }

  @Post()
  @RequirePermissions("sys:user:add")
  @ApiOperation({ summary: "Create user" })
  create(@Body() dto: CreateUserDto) {
    return this.userService.create(dto);
  }

  // 批量删除（放在 :id 路由前面，避免 "batch" 被当作 id 解析）
  @Delete("batch")
  @RequirePermissions("sys:user:delete")
  @ApiOperation({ summary: "Batch delete users" })
  batchRemove(@Body("ids") ids: number[]) {
    return this.userService.batchRemove(ids);
  }

  // 导出用户到 Excel (CSV)
  @Get("export")
  @RequirePermissions("sys:user:export")
  @ApiOperation({ summary: "Export users data to Excel (CSV)" })
  async exportUsers(
    @Res() res: FastifyReply,
    @Query("username") username?: string,
    @Query("status") status?: string,
    @Query("userType") userType?: string,
    @Query("deptId") deptId?: string,
    @Query("ids") ids?: string,
  ) {
    const idList = ids ? ids.split(",").map(Number).filter((id) => !isNaN(id)) : undefined;
    const buffer = await this.userService.exportUsers({
      username,
      status: status ? Number(status) : undefined,
      userType,
      deptId: deptId ? Number(deptId) : undefined,
      ids: idList,
    });
    res.header("Content-Type", "text/csv; charset=utf-8");
    res.header("Content-Disposition", "attachment; filename=users.csv");
    res.send(buffer);
  }

  // 下载导入模板
  @Get("template")
  @ApiOperation({ summary: "Download user import CSV template" })
  downloadTemplate(@Res() res: FastifyReply) {
    const buffer = this.userService.getImportTemplate();
    res.header("Content-Type", "text/csv; charset=utf-8");
    res.header("Content-Disposition", "attachment; filename=user_template.csv");
    res.send(buffer);
  }

  // 导入用户
  @Post("import")
  @RequirePermissions("sys:user:import")
  @UseInterceptors(FastifyFileInterceptor("file"))
  @ApiOperation({ summary: "Import users from CSV file" })
  importUsers(@UploadedFile() file: MulterFile) {
    if (!file) {
      throw new BadRequestException("请上传文件");
    }
    return this.userService.importUsers(file.buffer);
  }

  @Get(":id")
  @RequirePermissions("sys:user:list")
  @ApiOperation({ summary: "Get user by ID" })
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.userService.findOne(id);
  }

  @Put(":id")
  @RequirePermissions("sys:user:edit")
  @ApiOperation({ summary: "Update user" })
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateUserDto,
  ) {
    return this.userService.update(id, dto);
  }

  @Delete(":id")
  @RequirePermissions("sys:user:delete")
  @ApiOperation({ summary: "Delete user" })
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.userService.remove(id);
  }

  @Put(":id/roles")
  @RequirePermissions("sys:user:edit")
  @ApiOperation({ summary: "Assign roles to user" })
  assignRoles(
    @Param("id", ParseIntPipe) id: number,
    @Body("roleIds") roleIds: number[],
  ) {
    return this.userService.assignRoles(id, roleIds);
  }

  // 切换用户状态
  @Put(":id/status")
  @RequirePermissions("sys:user:edit")
  @ApiOperation({ summary: "Change user status" })
  changeStatus(
    @Param("id", ParseIntPipe) id: number,
    @Body("status") status: number,
    @CurrentUser("id") operatorId: number,
  ) {
    return this.userService.changeStatus(id, status, operatorId);
  }

  // 重置密码
  @Put(":id/reset-password")
  @RequirePermissions("sys:user:edit")
  @ApiOperation({ summary: "Reset user password" })
  resetPassword(
    @Param("id", ParseIntPipe) id: number,
    @Body("password") password?: string,
  ) {
    return this.userService.resetPassword(id, password);
  }

  // 切换用户离职/在职状态
  @Post(":id/quit")
  @RequirePermissions("sys:user:edit")
  @ApiOperation({ summary: "Toggle user quit status" })
  toggleQuit(@Param("id", ParseIntPipe) id: number) {
    return this.userService.toggleQuit(id);
  }

  // 审核通过用户
  @Post(":id/approve")
  @RequirePermissions("sys:user:edit")
  @ApiOperation({ summary: "Approve user registration" })
  approve(@Param("id", ParseIntPipe) id: number) {
    return this.userService.approve(id);
  }

  // 审核拒绝用户
  @Post(":id/reject")
  @RequirePermissions("sys:user:edit")
  @ApiOperation({ summary: "Reject user registration" })
  reject(@Param("id", ParseIntPipe) id: number) {
    return this.userService.reject(id);
  }
}
