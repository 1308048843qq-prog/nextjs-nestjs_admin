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
import { ProjectIssueService } from "./issue.service";
import { CreateIssueDto, UpdateIssueDto, QueryIssueDto } from "./dto/issue.dto";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { RequirePermissions } from "../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("project/issue")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("project/issue")
export class ProjectIssueController {
  constructor(private readonly service: ProjectIssueService) {}

  @Get()
  @RequirePermissions("project:issue:list")
  @ApiOperation({ summary: "问题分页列表" })
  findAll(@Query() query: QueryIssueDto) {
    return this.service.list(query);
  }

  @Post()
  @RequirePermissions("project:issue:add")
  @ApiOperation({ summary: "新增问题" })
  create(@Body() dto: CreateIssueDto) {
    return this.service.create(dto);
  }

  @Put(":id")
  @RequirePermissions("project:issue:edit")
  @ApiOperation({ summary: "编辑问题" })
  update(@Param("id", ParseIntPipe) id: number, @Body() dto: UpdateIssueDto) {
    return this.service.update(id, dto);
  }

  @Delete(":id")
  @RequirePermissions("project:issue:remove")
  @ApiOperation({ summary: "删除问题" })
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.service.remove(id);
  }
}
