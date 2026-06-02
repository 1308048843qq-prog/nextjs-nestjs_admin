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
import { ProjectCostService } from "./cost.service";
import { CreateCostDto, UpdateCostDto, QueryCostDto } from "./dto/cost.dto";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { RequirePermissions } from "../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("project/cost")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("project/cost")
export class ProjectCostController {
  constructor(private readonly service: ProjectCostService) {}

  @Get()
  @RequirePermissions("project:cost:list")
  @ApiOperation({ summary: "成本分页列表" })
  findAll(@Query() query: QueryCostDto) {
    return this.service.list(query);
  }

  @Post()
  @RequirePermissions("project:cost:add")
  @ApiOperation({ summary: "新增成本记录" })
  create(@Body() dto: CreateCostDto) {
    return this.service.create(dto);
  }

  @Put(":id")
  @RequirePermissions("project:cost:edit")
  @ApiOperation({ summary: "编辑成本记录" })
  update(@Param("id", ParseIntPipe) id: number, @Body() dto: UpdateCostDto) {
    return this.service.update(id, dto);
  }

  @Delete(":id")
  @RequirePermissions("project:cost:remove")
  @ApiOperation({ summary: "删除成本记录" })
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
