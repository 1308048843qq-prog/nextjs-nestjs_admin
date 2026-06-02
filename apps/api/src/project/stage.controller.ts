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
import { ProjectStageService } from "./stage.service";
import { CreateStageDto, UpdateStageDto, QueryStageDto } from "./dto/stage.dto";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { RequirePermissions } from "../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("project/stage")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("project/stage")
export class ProjectStageController {
  constructor(private readonly stageService: ProjectStageService) {}

  @Get()
  @RequirePermissions("project:stage:list")
  @ApiOperation({ summary: "查询项目阶段列表" })
  list(@Query() query: QueryStageDto) {
    return this.stageService.listByProject(query);
  }

  @Get(":id")
  @RequirePermissions("project:stage:list")
  @ApiOperation({ summary: "获取阶段详情" })
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.stageService.findOne(id);
  }

  @Post()
  @RequirePermissions("project:stage:add")
  @ApiOperation({ summary: "创建项目阶段" })
  create(@Body() dto: CreateStageDto) {
    return this.stageService.create(dto);
  }

  @Put(":id")
  @RequirePermissions("project:stage:edit")
  @ApiOperation({ summary: "更新项目阶段" })
  update(@Param("id", ParseIntPipe) id: number, @Body() dto: UpdateStageDto) {
    return this.stageService.update(id, dto);
  }

  @Delete(":id")
  @RequirePermissions("project:stage:remove")
  @ApiOperation({ summary: "删除项目阶段" })
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.stageService.remove(id);
  }
}
