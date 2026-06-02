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
import { ProjectService } from "./project.service";
import { ProjectActivityService } from "./activity.service";
import { CreateProjectDto } from "./dto/create-project.dto";
import { UpdateProjectDto } from "./dto/update-project.dto";
import { QueryProjectDto } from "./dto/query-project.dto";
import { ChangeProjectStatusDto } from "./dto/change-status.dto";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { RequirePermissions } from "../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("project")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("project/project")
export class ProjectController {
  constructor(
    private readonly projectService: ProjectService,
    private readonly activityService: ProjectActivityService,
  ) {}

  @Get()
  @RequirePermissions("project:project:list")
  @ApiOperation({ summary: "分页查询项目台账" })
  findAll(@Query() query: QueryProjectDto) {
    return this.projectService.findAll(query);
  }

  @Get(":id")
  @RequirePermissions("project:project:query")
  @ApiOperation({ summary: "获取项目详情" })
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.projectService.findOne(id);
  }

  @Get(":id/activities")
  @RequirePermissions("project:project:query")
  @ApiOperation({ summary: "查询项目动态时间线" })
  activities(
    @Param("id", ParseIntPipe) id: number,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.activityService.listByProject(
      id,
      page ? Number(page) : 1,
      pageSize ? Number(pageSize) : 20,
    );
  }

  @Post()
  @RequirePermissions("project:project:add")
  @ApiOperation({ summary: "创建项目" })
  create(@Body() dto: CreateProjectDto) {
    return this.projectService.create(dto);
  }

  @Put(":id")
  @RequirePermissions("project:project:edit")
  @ApiOperation({ summary: "更新项目" })
  update(@Param("id", ParseIntPipe) id: number, @Body() dto: UpdateProjectDto) {
    return this.projectService.update(id, dto);
  }

  @Put(":id/status")
  @RequirePermissions("project:project:edit")
  @ApiOperation({ summary: "项目状态流转" })
  changeStatus(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: ChangeProjectStatusDto,
  ) {
    return this.projectService.changeStatus(id, dto.status);
  }

  @Put(":id/archive")
  @RequirePermissions("project:project:edit")
  @ApiOperation({ summary: "归档项目" })
  archive(@Param("id", ParseIntPipe) id: number) {
    return this.projectService.setArchived(id, true);
  }

  @Put(":id/unarchive")
  @RequirePermissions("project:project:edit")
  @ApiOperation({ summary: "取消归档项目" })
  unarchive(@Param("id", ParseIntPipe) id: number) {
    return this.projectService.setArchived(id, false);
  }

  @Delete(":id")
  @RequirePermissions("project:project:remove")
  @ApiOperation({ summary: "删除项目" })
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.projectService.remove(id);
  }
}
