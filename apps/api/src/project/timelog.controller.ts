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
import { ProjectTimelogService } from "./timelog.service";
import { CreateTimelogDto, UpdateTimelogDto, QueryTimelogDto } from "./dto/timelog.dto";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { RequirePermissions } from "../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("project/timelog")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("project/timelog")
export class ProjectTimelogController {
  constructor(private readonly service: ProjectTimelogService) {}

  @Get()
  @RequirePermissions("project:timelog:list")
  @ApiOperation({ summary: "工时分页列表" })
  findAll(@Query() query: QueryTimelogDto) {
    return this.service.list(query);
  }

  @Post()
  @RequirePermissions("project:timelog:add")
  @ApiOperation({ summary: "新增工时" })
  create(@Body() dto: CreateTimelogDto) {
    return this.service.create(dto);
  }

  @Put(":id")
  @RequirePermissions("project:timelog:edit")
  @ApiOperation({ summary: "编辑工时" })
  update(@Param("id", ParseIntPipe) id: number, @Body() dto: UpdateTimelogDto) {
    return this.service.update(id, dto);
  }

  @Delete(":id")
  @RequirePermissions("project:timelog:remove")
  @ApiOperation({ summary: "删除工时" })
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
