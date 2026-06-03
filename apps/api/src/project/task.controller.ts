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
import { ProjectTaskService } from "./task.service";
import {
  CreateTaskDto,
  UpdateTaskDto,
  QueryTaskDto,
  QueryMyTaskDto,
  ChangeTaskStatusDto,
  CreateTaskDependencyDto,
} from "./dto/task.dto";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { RequirePermissions } from "../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("project/task")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("project/task")
export class ProjectTaskController {
  constructor(private readonly taskService: ProjectTaskService) {}

  @Get("my")
  @RequirePermissions("project:task:list")
  @ApiOperation({ summary: "查询我的任务" })
  findMyTasks(@Query() query: QueryMyTaskDto) {
    return this.taskService.findMyTasks(query);
  }

  @Get("my/stats")
  @RequirePermissions("project:task:list")
  @ApiOperation({ summary: "我的任务状态统计" })
  myStats() {
    return this.taskService.myTaskStats();
  }

  @Get("gantt")
  @RequirePermissions("project:task:list")
  @ApiOperation({ summary: "甘特图任务树 + 依赖（按项目）" })
  gantt(@Query("projectId", ParseIntPipe) projectId: number) {
    return this.taskService.gantt(projectId);
  }

  @Get("dep")
  @RequirePermissions("project:task:list")
  @ApiOperation({ summary: "任务依赖列表（按项目）" })
  listDeps(@Query("projectId", ParseIntPipe) projectId: number) {
    return this.taskService.listDeps(projectId);
  }

  @Post("dep")
  @RequirePermissions("project:task:edit")
  @ApiOperation({ summary: "新增任务依赖" })
  addDep(@Body() dto: CreateTaskDependencyDto) {
    return this.taskService.addDep(dto);
  }

  @Delete("dep/:id")
  @RequirePermissions("project:task:edit")
  @ApiOperation({ summary: "删除任务依赖" })
  removeDep(@Param("id", ParseIntPipe) id: number) {
    return this.taskService.removeDep(id);
  }

  @Get()
  @RequirePermissions("project:task:list")
  @ApiOperation({ summary: "分页查询任务列表" })
  findAll(@Query() query: QueryTaskDto) {
    return this.taskService.findAll(query);
  }

  @Get(":id")
  @RequirePermissions("project:task:list")
  @ApiOperation({ summary: "获取任务详情" })
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.taskService.findOne(id);
  }

  @Post()
  @RequirePermissions("project:task:add")
  @ApiOperation({ summary: "创建任务" })
  create(@Body() dto: CreateTaskDto) {
    return this.taskService.create(dto);
  }

  @Put(":id")
  @RequirePermissions("project:task:edit")
  @ApiOperation({ summary: "更新任务" })
  update(@Param("id", ParseIntPipe) id: number, @Body() dto: UpdateTaskDto) {
    return this.taskService.update(id, dto);
  }

  @Put(":id/status")
  @RequirePermissions("project:task:edit")
  @ApiOperation({ summary: "任务状态流转" })
  changeStatus(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: ChangeTaskStatusDto,
  ) {
    return this.taskService.changeStatus(id, dto.status);
  }

  @Delete(":id")
  @RequirePermissions("project:task:remove")
  @ApiOperation({ summary: "删除任务" })
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.taskService.remove(id);
  }
}
