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
import { NoticeService } from "./notice.service";
import { CreateNoticeDto } from "./dto/create-notice.dto";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../common/guards/permissions.guard";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("sys/notice")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("sys/notice")
export class NoticeController {
  constructor(private readonly service: NoticeService) {}

  @Get("my-list")
  @ApiOperation({ summary: "Get self inbox notice list" })
  getMyNotices(
    @CurrentUser("id") userId: number,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
    @Query("isRead") isRead?: string,
  ) {
    const p = Number(page) || 1;
    const ps = Number(pageSize) || 10;
    const r = isRead !== undefined && isRead !== "" ? Number(isRead) : undefined;
    return this.service.getMyNotices(userId, { page: p, pageSize: ps, isRead: r });
  }

  @Get("unread-count")
  @ApiOperation({ summary: "Get self unread notices count" })
  getUnreadCount(@CurrentUser("id") userId: number) {
    return this.service.getUnreadCount(userId);
  }

  @Put("read-all")
  @ApiOperation({ summary: "Mark all unread notices as read" })
  readAll(@CurrentUser("id") userId: number) {
    return this.service.readAll(userId);
  }

  @Put("read/:id")
  @ApiOperation({ summary: "Mark one notice as read" })
  read(
    @Param("id", ParseIntPipe) id: number,
    @CurrentUser("id") userId: number,
  ) {
    return this.service.read(id, userId);
  }

  @Post()
  @UseGuards(PermissionsGuard)
  @RequirePermissions("sys:notice:add")
  @ApiOperation({ summary: "Create notice" })
  create(@Body() dto: CreateNoticeDto, @CurrentUser("id") userId: number) {
    return this.service.create(dto, userId);
  }

  @Get()
  @UseGuards(PermissionsGuard)
  @RequirePermissions("sys:notice:list")
  @ApiOperation({ summary: "List notices with pagination" })
  findAll(
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
    @Query("title") title?: string,
    @Query("noticeType") noticeType?: string,
    @Query("status") status?: string,
  ) {
    const p = Number(page) || 1;
    const ps = Number(pageSize) || 10;
    const nt = noticeType !== undefined && noticeType !== "" ? Number(noticeType) : undefined;
    const s = status !== undefined && status !== "" ? Number(status) : undefined;
    return this.service.findAll({ page: p, pageSize: ps, title, noticeType: nt, status: s });
  }

  @Get(":id")
  @UseGuards(PermissionsGuard)
  @RequirePermissions("sys:notice:query")
  @ApiOperation({ summary: "Get notice details" })
  findOne(@Param("id", ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Put(":id")
  @UseGuards(PermissionsGuard)
  @RequirePermissions("sys:notice:edit")
  @ApiOperation({ summary: "Update notice" })
  update(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: CreateNoticeDto,
    @CurrentUser("id") userId: number,
  ) {
    return this.service.update(id, dto, userId);
  }

  @Delete(":id")
  @UseGuards(PermissionsGuard)
  @RequirePermissions("sys:notice:remove")
  @ApiOperation({ summary: "Delete notice" })
  remove(@Param("id", ParseIntPipe) id: number) {
    return this.service.remove(id);
  }

  @Put(":id/publish")
  @UseGuards(PermissionsGuard)
  @RequirePermissions("sys:notice:edit")
  @ApiOperation({ summary: "Publish notice" })
  publish(
    @Param("id", ParseIntPipe) id: number,
    @CurrentUser("id") userId: number,
  ) {
    return this.service.publish(id, userId);
  }

  @Get(":id/send-logs")
  @UseGuards(PermissionsGuard)
  @RequirePermissions("sys:notice:query")
  @ApiOperation({ summary: "Get notice push distribution logs" })
  getSendLogs(
    @Param("id", ParseIntPipe) id: number,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    const p = Number(page) || 1;
    const ps = Number(pageSize) || 10;
    return this.service.getSendLogs(id, p, ps);
  }

  @Post(":id/retry")
  @UseGuards(PermissionsGuard)
  @RequirePermissions("sys:notice:edit")
  @ApiOperation({ summary: "Retry failed notice push channels" })
  retryPublish(
    @Param("id", ParseIntPipe) id: number,
    @CurrentUser("id") userId: number,
  ) {
    return this.service.retryPublish(id, userId);
  }
}
