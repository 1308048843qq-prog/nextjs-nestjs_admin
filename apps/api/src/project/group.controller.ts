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
import { ProjectGroupService } from "./group.service";
import {
  CreateProjectGroupDto,
  UpdateProjectGroupDto,
  QueryProjectGroupDto,
} from "./dto/group.dto";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { RequirePermissions } from "../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("project")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("project/group")
export class ProjectGroupController {
  constructor(private readonly groupService: ProjectGroupService) {}

  @Get("tree")
  @RequirePermissions("project:group:list")
  @ApiOperation({ summary: "项目分组树" })
  tree(@Query() query: QueryProjectGroupDto) {
    return this.groupService.tree(query);
  }

  @Get()
  @RequirePermissions("project:group:list")
  @ApiOperation({ summary: "项目分组扁平列表" })
  findFlat(@Query() query: QueryProjectGroupDto) {
    return this.groupService.findFlat(query);
  }

  @Get(":id")
  @RequirePermissions("project:group:list")
  @ApiOperation({ summary: "项目分组详情" })
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.groupService.findOne(id);
  }

  @Post()
  @RequirePermissions("project:group:add")
  @ApiOperation({ summary: "创建项目分组" })
  create(@Body() dto: CreateProjectGroupDto) {
    return this.groupService.create(dto);
  }

  @Put(":id")
  @RequirePermissions("project:group:edit")
  @ApiOperation({ summary: "更新项目分组" })
  update(@Param("id", ParseIntPipe) id: number, @Body() dto: UpdateProjectGroupDto) {
    return this.groupService.update(id, dto);
  }

  @Delete(":id")
  @RequirePermissions("project:group:remove")
  @ApiOperation({ summary: "删除项目分组" })
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.groupService.remove(id);
  }
}
