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
import { DeptService } from "./dept.service";
import { CreateDeptDto } from "./dto/create-dept.dto";
import { UpdateDeptDto } from "./dto/update-dept.dto";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../common/guards/permissions.guard";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from "@nestjs/swagger";

@ApiTags("sys/dept")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("sys/dept")
export class DeptController {
  constructor(private deptService: DeptService) {}

  @Get()
  @RequirePermissions("sys:dept:list")
  @ApiOperation({ summary: "部门平铺列表" })
  @ApiQuery({ name: "deptName", required: false, type: String })
  @ApiQuery({ name: "status", required: false, type: Number })
  findAll(
    @Query("deptName") deptName?: string,
    @Query("status") status?: string,
  ) {
    return this.deptService.findAll({
      deptName,
      status: status !== undefined && status !== "" ? Number(status) : undefined,
    });
  }

  @Get("tree")
  @RequirePermissions("sys:dept:list")
  @ApiOperation({ summary: "部门树形结构" })
  @ApiQuery({ name: "deptName", required: false, type: String })
  @ApiQuery({ name: "status", required: false, type: Number })
  findTree(
    @Query("deptName") deptName?: string,
    @Query("status") status?: string,
  ) {
    return this.deptService.findTree({
      deptName,
      status: status !== undefined && status !== "" ? Number(status) : undefined,
    });
  }

  @Get(":id")
  @RequirePermissions("sys:dept:list")
  @ApiOperation({ summary: "部门详情" })
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.deptService.findOne(id);
  }

  @Post()
  @RequirePermissions("sys:dept:add")
  @ApiOperation({ summary: "创建部门" })
  create(@Body() dto: CreateDeptDto) {
    return this.deptService.create(dto);
  }

  @Put("move")
  @RequirePermissions("sys:dept:edit")
  @ApiOperation({ summary: "拖拽移动部门" })
  move(
    @Body("id", ParseIntPipe) id: number,
    @Body("parentId") parentId: number | null,
    @Body("sort", ParseIntPipe) sort: number,
  ) {
    return this.deptService.move(id, parentId ?? null, sort);
  }

  @Put(":id")
  @RequirePermissions("sys:dept:edit")
  @ApiOperation({ summary: "更新部门" })
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateDeptDto,
  ) {
    return this.deptService.update(id, dto);
  }

  @Delete(":id")
  @RequirePermissions("sys:dept:delete")
  @ApiOperation({ summary: "删除部门" })
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.deptService.remove(id);
  }
}
