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
  @ApiOperation({ summary: "Get current user chat rooms (private + group)" })
  getRooms(@CurrentUser("id") userId: number) {
    return this.chatService.getRooms(userId);
  }

  @Get("private/:friendId/history")
  @ApiOperation({ summary: "Get private chat history with a user" })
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
  @ApiOperation({ summary: "Get group chat history" })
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
  @ApiOperation({ summary: "Get group members" })
  getGroupMembers(
    @CurrentUser("id") userId: number,
    @Param("groupId", ParseIntPipe) groupId: number,
  ) {
    return this.chatService.getGroupMembers(groupId, userId);
  }

  @Post("group")
  @ApiOperation({ summary: "Create a chat group" })
  createGroup(
    @CurrentUser("id") userId: number,
    @Body() body: { name: string; memberIds: number[] },
  ) {
    return this.chatService.createGroup(body.name, userId, body.memberIds || []);
  }

  // HTTP 单聊发送
  @Post("send")
  @ApiOperation({ summary: "Send private chat message via HTTP" })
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
  @ApiOperation({ summary: "Mark messages from sender as read" })
  markAsRead(
    @CurrentUser("id") userId: number,
    @Param("senderId", ParseIntPipe) senderId: number,
  ) {
    return this.chatService.markAsRead(userId, senderId);
  }

  // 获取未读聊天消息总数
  @Get("unread-count")
  @ApiOperation({ summary: "Get total unread messages count" })
  getUnreadCount(@CurrentUser("id") userId: number) {
    return this.chatService.getUnreadCount(userId);
  }

  // 检查好友是否在线
  @Get("online/:userId")
  @ApiOperation({ summary: "Check if a friend is online" })
  isOnline(@Param("userId", ParseIntPipe) userId: number) {
    const online = this.chatService.isOnline(userId);
    return { online };
  }

  // 清空单聊聊天记录
  @Delete("clear/:targetId")
  @ApiOperation({ summary: "Clear private chat history" })
  clearChatHistory(
    @CurrentUser("id") userId: number,
    @Param("targetId", ParseIntPipe) targetId: number,
  ) {
    return this.chatService.clearChatHistory(userId, targetId);
  }

  // 拉黑好友
  @Post("block/:targetId")
  @ApiOperation({ summary: "Block a user" })
  blockUser(
    @CurrentUser("id") userId: number,
    @Param("targetId", ParseIntPipe) targetId: number,
  ) {
    return this.chatService.blockUser(userId, targetId);
  }

  // 移出黑名单
  @Delete("block/:targetId")
  @ApiOperation({ summary: "Unblock a user" })
  unblockUser(
    @CurrentUser("id") userId: number,
    @Param("targetId", ParseIntPipe) targetId: number,
  ) {
    return this.chatService.unblockUser(userId, targetId);
  }

  // 获取黑名单列表
  @Get("blacklist")
  @ApiOperation({ summary: "Get blocked users list" })
  getBlacklist(@CurrentUser("id") userId: number) {
    return this.chatService.getBlacklist(userId);
  }

  // 检查自己是否被对方拉黑
  @Get("blocked/:targetId")
  @ApiOperation({ summary: "Check if blocked by target user" })
  isBlocked(
    @CurrentUser("id") userId: number,
    @Param("targetId", ParseIntPipe) targetId: number,
  ) {
    return this.chatService.isBlocked(userId, targetId);
  }

  // 修改群名与公告
  @Put("group/:groupId")
  @ApiOperation({ summary: "Update chat group information" })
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
  @ApiOperation({ summary: "Dissolve a chat group" })
  dissolveGroup(
    @CurrentUser("id") userId: number,
    @Param("groupId", ParseIntPipe) groupId: number,
  ) {
    return this.chatService.dissolveGroup(userId, groupId);
  }

  // 退群
  @Post("group/:groupId/quit")
  @ApiOperation({ summary: "Quit a chat group" })
  quitGroup(
    @CurrentUser("id") userId: number,
    @Param("groupId", ParseIntPipe) groupId: number,
  ) {
    return this.chatService.quitGroup(userId, groupId);
  }

  // 邀请群成员
  @Post("group/:groupId/members")
  @ApiOperation({ summary: "Invite members to chat group" })
  addGroupMembers(
    @CurrentUser("id") userId: number,
    @Param("groupId", ParseIntPipe) groupId: number,
    @Body("memberIds") memberIds: number[],
  ) {
    return this.chatService.addGroupMembers(userId, groupId, memberIds);
  }

  // 踢出群成员
  @Delete("group/:groupId/members/:memberId")
  @ApiOperation({ summary: "Kick out member from chat group" })
  removeGroupMember(
    @CurrentUser("id") userId: number,
    @Param("groupId", ParseIntPipe) groupId: number,
    @Param("memberId", ParseIntPipe) memberId: number,
  ) {
    return this.chatService.removeGroupMember(userId, groupId, memberId);
  }

  // 设置群管理员
  @Post("group/:groupId/admin/:memberId")
  @ApiOperation({ summary: "Set group administrator role" })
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
  @ApiOperation({ summary: "Mute or unmute group member" })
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
  @ApiOperation({ summary: "Transfer group ownership to another member" })
  transferGroupOwner(
    @CurrentUser("id") userId: number,
    @Param("groupId", ParseIntPipe) groupId: number,
    @Param("newOwnerId", ParseIntPipe) newOwnerId: number,
  ) {
    return this.chatService.transferGroupOwner(userId, groupId, newOwnerId);
  }

  // HTTP 方式发送群消息
  @Post("group/:groupId/message")
  @ApiOperation({ summary: "Send group chat message via HTTP" })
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
  @ApiOperation({ summary: "Get group chat history messages" })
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
