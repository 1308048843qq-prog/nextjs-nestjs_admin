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
import { ProjectCommentService } from "./comment.service";
import { CreateCommentDto, UpdateCommentDto, QueryCommentDto } from "./dto/comment.dto";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { RequirePermissions } from "../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("project/comment")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("project/comment")
export class ProjectCommentController {
  constructor(private readonly commentService: ProjectCommentService) {}

  @Get()
  @RequirePermissions("project:comment:list")
  @ApiOperation({ summary: "按任务分页查询评论" })
  findAll(@Query() query: QueryCommentDto) {
    return this.commentService.listByTask(query);
  }

  @Post()
  @RequirePermissions("project:comment:add")
  @ApiOperation({ summary: "新增评论" })
  create(@Body() dto: CreateCommentDto) {
    return this.commentService.create(dto);
  }

  @Put(":id")
  @RequirePermissions("project:comment:edit")
  @ApiOperation({ summary: "编辑评论" })
  update(@Param("id", ParseIntPipe) id: number, @Body() dto: UpdateCommentDto) {
    return this.commentService.update(id, dto);
  }

  @Delete(":id")
  @RequirePermissions("project:comment:remove")
  @ApiOperation({ summary: "删除评论" })
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.commentService.remove(id);
  }
}
