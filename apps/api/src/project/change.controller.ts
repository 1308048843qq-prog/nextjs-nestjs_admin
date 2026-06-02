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
import { ProjectChangeService } from "./change.service";
import {
  CreateChangeDto,
  UpdateChangeDto,
  QueryChangeDto,
  SubmitChangeDto,
} from "./dto/change.dto";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { RequirePermissions } from "../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("project/change")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("project/change")
export class ProjectChangeController {
  constructor(private readonly service: ProjectChangeService) {}

  @Get()
  @RequirePermissions("project:change:list")
  @ApiOperation({ summary: "变更分页列表" })
  findAll(@Query() query: QueryChangeDto) {
    return this.service.list(query);
  }

  @Post()
  @RequirePermissions("project:change:add")
  @ApiOperation({ summary: "新增变更" })
  create(@Body() dto: CreateChangeDto) {
    return this.service.create(dto);
  }

  @Put(":id")
  @RequirePermissions("project:change:edit")
  @ApiOperation({ summary: "编辑变更" })
  update(@Param("id", ParseIntPipe) id: number, @Body() dto: UpdateChangeDto) {
    return this.service.update(id, dto);
  }

  @Post(":id/submit")
  @RequirePermissions("project:change:edit")
  @ApiOperation({ summary: "提交变更进入审批流" })
  submit(@Param("id", ParseIntPipe) id: number, @Body() dto: SubmitChangeDto) {
    return this.service.submit(id, dto);
  }

  @Delete(":id")
  @RequirePermissions("project:change:remove")
  @ApiOperation({ summary: "删除变更" })
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
