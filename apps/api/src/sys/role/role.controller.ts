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
} from "@nestjs/common";
import { RoleService } from "./role.service";
import { CreateRoleDto } from "./dto/create-role.dto";
import { UpdateRoleDto } from "./dto/update-role.dto";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../common/guards/permissions.guard";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("sys/role")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("sys/role")
export class RoleController {
  constructor(private roleService: RoleService) {}

  @Get()
  @RequirePermissions("sys:role:list")
  @ApiOperation({ summary: "List roles" })
  findAll(
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
    @Query("name") name?: string,
    @Query("code") code?: string,
    @Query("status") status?: string,
  ) {
    return this.roleService.findAll(
      Number(page) || 1,
      Number(pageSize) || 10,
      {
        name,
        code,
        status: status !== undefined && status !== '' ? Number(status) : undefined,
      },
    );
  }

  @Get("simple")
  @RequirePermissions("sys:role:list")
  @ApiOperation({ summary: "Get simple role list for dropdown" })
  findAllSimple() {
    return this.roleService.findAllSimple();
  }

  @Get(":id")
  @RequirePermissions("sys:role:list")
  @ApiOperation({ summary: "Get role by ID" })
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.roleService.findOne(id);
  }

  @Post()
  @RequirePermissions("sys:role:add")
  @ApiOperation({ summary: "Create role" })
  create(@Body() dto: CreateRoleDto) {
    return this.roleService.create(dto);
  }

  @Put(":id")
  @RequirePermissions("sys:role:edit")
  @ApiOperation({ summary: "Update role" })
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateRoleDto,
  ) {
    return this.roleService.update(id, dto);
  }

  @Delete(":id")
  @RequirePermissions("sys:role:delete")
  @ApiOperation({ summary: "Delete role" })
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.roleService.remove(id);
  }

  @Put(":id/status")
  @RequirePermissions("sys:role:edit")
  @ApiOperation({ summary: "Change role status" })
  changeStatus(
    @Param("id", ParseIntPipe) id: number,
    @Body("status") status: number,
  ) {
    return this.roleService.changeStatus(id, status);
  }

  @Put(":id/menus")
  @RequirePermissions("sys:role:edit")
  @ApiOperation({ summary: "Assign menus to role" })
  assignMenus(
    @Param("id", ParseIntPipe) id: number,
    @Body("menuIds") menuIds: number[],
  ) {
    return this.roleService.assignMenus(id, menuIds);
  }

  @Put(":id/depts")
  @RequirePermissions("sys:role:edit")
  @ApiOperation({ summary: "Assign data-scope departments to role" })
  assignDepts(
    @Param("id", ParseIntPipe) id: number,
    @Body("deptIds") deptIds: number[],
  ) {
    return this.roleService.assignDepts(id, deptIds);
  }
}
