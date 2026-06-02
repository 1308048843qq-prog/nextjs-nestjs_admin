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
import { ProjectBudgetService } from "./budget.service";
import { CreateBudgetDto, UpdateBudgetDto, QueryBudgetDto } from "./dto/budget.dto";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { RequirePermissions } from "../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("project/budget")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("project/budget")
export class ProjectBudgetController {
  constructor(private readonly service: ProjectBudgetService) {}

  @Get("summary")
  @RequirePermissions("project:budget:list")
  @ApiOperation({ summary: "预算 vs 成本偏差汇总" })
  summary(@Query("projectId", ParseIntPipe) projectId: number) {
    return this.service.summary(projectId);
  }

  @Get()
  @RequirePermissions("project:budget:list")
  @ApiOperation({ summary: "预算分页列表" })
  findAll(@Query() query: QueryBudgetDto) {
    return this.service.list(query);
  }

  @Post()
  @RequirePermissions("project:budget:add")
  @ApiOperation({ summary: "新增预算条目" })
  create(@Body() dto: CreateBudgetDto) {
    return this.service.create(dto);
  }

  @Put(":id")
  @RequirePermissions("project:budget:edit")
  @ApiOperation({ summary: "编辑预算条目" })
  update(@Param("id", ParseIntPipe) id: number, @Body() dto: UpdateBudgetDto) {
    return this.service.update(id, dto);
  }

  @Delete(":id")
  @RequirePermissions("project:budget:remove")
  @ApiOperation({ summary: "删除预算条目" })
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
