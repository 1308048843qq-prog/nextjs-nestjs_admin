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
import { ProjectRiskService } from "./risk.service";
import { CreateRiskDto, UpdateRiskDto, QueryRiskDto } from "./dto/risk.dto";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { RequirePermissions } from "../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("project/risk")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("project/risk")
export class ProjectRiskController {
  constructor(private readonly service: ProjectRiskService) {}

  @Get()
  @RequirePermissions("project:risk:list")
  @ApiOperation({ summary: "风险分页列表" })
  findAll(@Query() query: QueryRiskDto) {
    return this.service.list(query);
  }

  @Post()
  @RequirePermissions("project:risk:add")
  @ApiOperation({ summary: "新增风险" })
  create(@Body() dto: CreateRiskDto) {
    return this.service.create(dto);
  }

  @Put(":id")
  @RequirePermissions("project:risk:edit")
  @ApiOperation({ summary: "编辑风险" })
  update(@Param("id", ParseIntPipe) id: number, @Body() dto: UpdateRiskDto) {
    return this.service.update(id, dto);
  }

  @Delete(":id")
  @RequirePermissions("project:risk:remove")
  @ApiOperation({ summary: "删除风险" })
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
