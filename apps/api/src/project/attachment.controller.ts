import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  ParseIntPipe,
  UseGuards,
} from "@nestjs/common";
import { ProjectAttachmentService } from "./attachment.service";
import { CreateAttachmentDto, QueryAttachmentDto } from "./dto/attachment.dto";
import { JwtAuthGuard } from "../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../common/guards/permissions.guard";
import { RequirePermissions } from "../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("project/attachment")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("project/attachment")
export class ProjectAttachmentController {
  constructor(private readonly attachmentService: ProjectAttachmentService) {}

  @Get()
  @RequirePermissions("project:attachment:list")
  @ApiOperation({ summary: "按项目/任务查询附件" })
  list(@Query() query: QueryAttachmentDto) {
    return this.attachmentService.list(query);
  }

  @Post()
  @RequirePermissions("project:attachment:add")
  @ApiOperation({ summary: "关联已上传文件为附件" })
  create(@Body() dto: CreateAttachmentDto) {
    return this.attachmentService.create(dto);
  }

  @Delete(":id")
  @RequirePermissions("project:attachment:remove")
  @ApiOperation({ summary: "删除附件" })
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.attachmentService.remove(id);
  }
}
