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
import { ChatService } from "./chat.service";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { CurrentUser } from "../../common/decorators/current-user.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("sys/chat")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("sys/chat")
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Get("rooms")
  @ApiOperation({ summary: "获取当前用户的聊天室列表（单聊 + 群聊）" })
  getRooms(@CurrentUser("id") userId: number) {
    return this.chatService.getRooms(userId);
  }

  @Get("private/:friendId/history")
  @ApiOperation({ summary: "分页获取与指定好友的单聊历史消息记录" })
  getPrivateHistory(
    @CurrentUser("id") userId: number,
    @Param("friendId", ParseIntPipe) friendId: number,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.chatService.getPrivateHistory(
      userId,
      friendId,
      Number(page) || 1,
      Number(pageSize) || 50,
    );
  }

  @Get("group/:groupId/history")
  @ApiOperation({ summary: "分页获取指定群聊的历史消息记录" })
  getGroupHistory(
    @CurrentUser("id") userId: number,
    @Param("groupId", ParseIntPipe) groupId: number,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.chatService.getGroupHistory(
      userId,
      groupId,
      Number(page) || 1,
      Number(pageSize) || 50,
    );
  }

  @Get("group/:groupId/members")
  @ApiOperation({ summary: "获取群组成员列表（带禁言及管理员标记）" })
  getGroupMembers(
    @CurrentUser("id") userId: number,
    @Param("groupId", ParseIntPipe) groupId: number,
  ) {
    return this.chatService.getGroupMembers(groupId, userId);
  }

  @Post("group")
  @ApiOperation({ summary: "创建聊天群组并邀请初始成员" })
  createGroup(
    @CurrentUser("id") userId: number,
    @Body() body: { name: string; memberIds: number[] },
  ) {
    return this.chatService.createGroup(body.name, userId, body.memberIds || []);
  }

  // HTTP 单聊发送
  @Post("send")
  @ApiOperation({ summary: "通过 HTTP 接口发送单聊消息" })
  sendPrivateMessage(
    @CurrentUser("id") userId: number,
    @Body("receiverId", ParseIntPipe) receiverId: number,
    @Body("content") content: string,
    @Body("msgType") msgType?: number,
  ) {
    return this.chatService.sendPrivateMessageHttp(userId, receiverId, content, msgType || 1);
  }

  // 标记好友来信已读
  @Post("read/:senderId")
  @ApiOperation({ summary: "标记指定发送方的未读聊天消息为已读" })
  markAsRead(
    @CurrentUser("id") userId: number,
    @Param("senderId", ParseIntPipe) senderId: number,
  ) {
    return this.chatService.markAsRead(userId, senderId);
  }

  // 获取未读聊天消息总数
  @Get("unread-count")
  @ApiOperation({ summary: "获取当前用户所有聊天通道的未读消息总数" })
  getUnreadCount(@CurrentUser("id") userId: number) {
    return this.chatService.getUnreadCount(userId);
  }

  // 检查好友是否在线
  @Get("online/:userId")
  @ApiOperation({ summary: "检查指定好友当前是否在线" })
  isOnline(@Param("userId", ParseIntPipe) userId: number) {
    const online = this.chatService.isOnline(userId);
    return { online };
  }

  // 清空单聊聊天记录
  @Delete("clear/:targetId")
  @ApiOperation({ summary: "清空与指定用户的单聊历史消息记录" })
  clearChatHistory(
    @CurrentUser("id") userId: number,
    @Param("targetId", ParseIntPipe) targetId: number,
  ) {
    return this.chatService.clearChatHistory(userId, targetId);
  }

  // 拉黑好友
  @Post("block/:targetId")
  @ApiOperation({ summary: "将指定用户加入黑名单（限制来信）" })
  blockUser(
    @CurrentUser("id") userId: number,
    @Param("targetId", ParseIntPipe) targetId: number,
  ) {
    return this.chatService.blockUser(userId, targetId);
  }

  // 移出黑名单
  @Delete("block/:targetId")
  @ApiOperation({ summary: "将指定用户从黑名单中移出" })
  unblockUser(
    @CurrentUser("id") userId: number,
    @Param("targetId", ParseIntPipe) targetId: number,
  ) {
    return this.chatService.unblockUser(userId, targetId);
  }

  // 获取黑名单列表
  @Get("blacklist")
  @ApiOperation({ summary: "获取当前用户的黑名单列表" })
  getBlacklist(@CurrentUser("id") userId: number) {
    return this.chatService.getBlacklist(userId);
  }

  // 检查自己是否被对方拉黑
  @Get("blocked/:targetId")
  @ApiOperation({ summary: "检查自己是否被指定目标用户拉黑" })
  isBlocked(
    @CurrentUser("id") userId: number,
    @Param("targetId", ParseIntPipe) targetId: number,
  ) {
    return this.chatService.isBlocked(userId, targetId);
  }

  // 修改群名与公告
  @Put("group/:groupId")
  @ApiOperation({ summary: "更新群组基本信息（群名与公告描述）" })
  updateGroup(
    @CurrentUser("id") userId: number,
    @Param("groupId", ParseIntPipe) groupId: number,
    @Body("name") name?: string,
    @Body("announcement") announcement?: string,
  ) {
    return this.chatService.updateGroup(userId, groupId, name, announcement);
  }

  // 解散群聊
  @Delete("group/:groupId")
  @ApiOperation({ summary: "解散指定的聊天群组（仅群主可用）" })
  dissolveGroup(
    @CurrentUser("id") userId: number,
    @Param("groupId", ParseIntPipe) groupId: number,
  ) {
    return this.chatService.dissolveGroup(userId, groupId);
  }

  // 退群
  @Post("group/:groupId/quit")
  @ApiOperation({ summary: "主动退出指定的聊天群组" })
  quitGroup(
    @CurrentUser("id") userId: number,
    @Param("groupId", ParseIntPipe) groupId: number,
  ) {
    return this.chatService.quitGroup(userId, groupId);
  }

  // 邀请群成员
  @Post("group/:groupId/members")
  @ApiOperation({ summary: "邀请新成员批量加入指定聊天群组" })
  addGroupMembers(
    @CurrentUser("id") userId: number,
    @Param("groupId", ParseIntPipe) groupId: number,
    @Body("memberIds") memberIds: number[],
  ) {
    return this.chatService.addGroupMembers(userId, groupId, memberIds);
  }

  // 踢出群成员
  @Delete("group/:groupId/members/:memberId")
  @ApiOperation({ summary: "从聊天群组中踢出指定成员" })
  removeGroupMember(
    @CurrentUser("id") userId: number,
    @Param("groupId", ParseIntPipe) groupId: number,
    @Param("memberId", ParseIntPipe) memberId: number,
  ) {
    return this.chatService.removeGroupMember(userId, groupId, memberId);
  }

  // 设置群管理员
  @Post("group/:groupId/admin/:memberId")
  @ApiOperation({ summary: "设置或取消群组管理员角色" })
  setGroupAdmin(
    @CurrentUser("id") userId: number,
    @Param("groupId", ParseIntPipe) groupId: number,
    @Param("memberId", ParseIntPipe) memberId: number,
    @Body("enable") enable: boolean,
  ) {
    return this.chatService.setGroupAdmin(userId, groupId, memberId, enable);
  }

  // 对群成员禁言控制
  @Post("group/:groupId/mute/:memberId")
  @ApiOperation({ summary: "禁言或取消禁言指定的群组成员" })
  setGroupMuted(
    @CurrentUser("id") userId: number,
    @Param("groupId", ParseIntPipe) groupId: number,
    @Param("memberId", ParseIntPipe) memberId: number,
    @Body("muted") muted: boolean,
  ) {
    return this.chatService.setGroupMuted(userId, groupId, memberId, muted);
  }

  // 转移群主
  @Post("group/:groupId/transfer/:newOwnerId")
  @ApiOperation({ summary: "转让群主所有权给指定的群成员" })
  transferGroupOwner(
    @CurrentUser("id") userId: number,
    @Param("groupId", ParseIntPipe) groupId: number,
    @Param("newOwnerId", ParseIntPipe) newOwnerId: number,
  ) {
    return this.chatService.transferGroupOwner(userId, groupId, newOwnerId);
  }

  // HTTP 方式发送群消息
  @Post("group/:groupId/message")
  @ApiOperation({ summary: "通过 HTTP 接口向群组发送聊天消息" })
  sendGroupMessage(
    @CurrentUser("id") userId: number,
    @Param("groupId", ParseIntPipe) groupId: number,
    @Body("content") content: string,
    @Body("msgType") msgType?: number,
  ) {
    return this.chatService.sendGroupMessageHttp(userId, groupId, content, msgType || 1);
  }

  // 获取群消息记录 (对齐 Java /chat/group/{groupId}/messages 路径)
  @Get("group/:groupId/messages")
  @ApiOperation({ summary: "获取群聊历史消息列表（兼容通道）" })
  getGroupMessages(
    @CurrentUser("id") userId: number,
    @Param("groupId", ParseIntPipe) groupId: number,
    @Query("page") page?: string,
    @Query("pageSize") pageSize?: string,
  ) {
    return this.chatService.getGroupHistory(
      userId,
      groupId,
      Number(page) || 1,
      Number(pageSize) || 50,
    );
  }
}
