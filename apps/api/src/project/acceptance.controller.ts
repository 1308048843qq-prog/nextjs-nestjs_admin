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
import { ProjectAcceptanceService } from "./acceptance.service";
import {
  CreateAcceptanceDto,
  UpdateAcceptanceDto,
  DecideAcceptanceDto,
  QueryAcceptanceDto,
} from "./dto/acceptance.dto";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { RequirePermissions } from "../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("project/acceptance")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("project/acceptance")
export class ProjectAcceptanceController {
  constructor(private readonly service: ProjectAcceptanceService) {}

  @Get()
  @RequirePermissions("project:acceptance:list")
  @ApiOperation({ summary: "验收分页列表" })
  findAll(@Query() query: QueryAcceptanceDto) {
    return this.service.list(query);
  }

  @Post()
  @RequirePermissions("project:acceptance:add")
  @ApiOperation({ summary: "新增验收单" })
  create(@Body() dto: CreateAcceptanceDto) {
    return this.service.create(dto);
  }

  @Put(":id")
  @RequirePermissions("project:acceptance:edit")
  @ApiOperation({ summary: "编辑验收单" })
  update(@Param("id", ParseIntPipe) id: number, @Body() dto: UpdateAcceptanceDto) {
    return this.service.update(id, dto);
  }

  @Post(":id/decide")
  @RequirePermissions("project:acceptance:edit")
  @ApiOperation({ summary: "提交验收结论" })
  decide(@Param("id", ParseIntPipe) id: number, @Body() dto: DecideAcceptanceDto) {
    return this.service.decide(id, dto);
  }

  @Delete(":id")
  @RequirePermissions("project:acceptance:remove")
  @ApiOperation({ summary: "删除验收单" })
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
