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
import { ProjectResourceService } from "./resource.service";
import { CreateResourceDto, UpdateResourceDto, QueryResourceDto } from "./dto/resource.dto";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { RequirePermissions } from "../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("project/resource")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("project/resource")
export class ProjectResourceController {
  constructor(private readonly service: ProjectResourceService) {}

  @Get("load")
  @RequirePermissions("project:resource:list")
  @ApiOperation({ summary: "人员负载分析（跨项目按人员汇总投入）" })
  load() {
    return this.service.personnelLoad();
  }

  @Get()
  @RequirePermissions("project:resource:list")
  @ApiOperation({ summary: "资源投入分页列表" })
  findAll(@Query() query: QueryResourceDto) {
    return this.service.list(query);
  }

  @Post()
  @RequirePermissions("project:resource:add")
  @ApiOperation({ summary: "新增资源投入" })
  create(@Body() dto: CreateResourceDto) {
    return this.service.create(dto);
  }

  @Put(":id")
  @RequirePermissions("project:resource:edit")
  @ApiOperation({ summary: "编辑资源投入" })
  update(@Param("id", ParseIntPipe) id: number, @Body() dto: UpdateResourceDto) {
    return this.service.update(id, dto);
  }

  @Delete(":id")
  @RequirePermissions("project:resource:remove")
  @ApiOperation({ summary: "删除资源投入" })
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
