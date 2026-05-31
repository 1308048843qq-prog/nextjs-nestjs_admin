import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";

@Injectable()
export class ChatService {
  constructor(readonly prisma: PrismaService) {}

  /** 校验某用户是否为指定群成员，非成员则抛 403。租户隔离由拦截器保证(仅匹配同租户成员)。 */
  private async assertMember(groupId: number, userId: number) {
    const member = await this.prisma.sysChatGroupMember.findFirst({
      where: { groupId, userId },
    });
    if (!member) {
      throw new ForbiddenException("您不是该群成员");
    }
  }

  async getRooms(userId: number) {
    // 联系人列表面向同租户全体用户：__skipDataScope 越过操作者数据权限(否则仅本人会被清空)，仍受租户隔离约束
    const users = await this.prisma.sysUser.findMany({
      where: {
        id: { not: userId },
        status: 1,
        deleted: 0,
      },
      select: {
        id: true,
        username: true,
        nickname: true,
        avatar: true,
      },
      __skipDataScope: true,
    } as any);

    const privateRooms = users.map((u) => ({
      id: `p_${u.id}`,
      type: "private",
      targetId: u.id,
      name: u.nickname || u.username,
      avatar: u.avatar || "",
      unread: 0,
    }));

    const myGroupMembers = await this.prisma.sysChatGroupMember.findMany({
      where: { userId },
      select: { groupId: true },
    });
    const groupIds = myGroupMembers.map((m) => m.groupId);

    const groups = await this.prisma.sysChatGroup.findMany({
      where: {
        id: { in: groupIds },
        status: 1,
      },
    });

    const groupRooms = groups.map((g) => ({
      id: `g_${g.id}`,
      type: "group",
      targetId: g.id,
      name: g.name,
      avatar: (g as any).avatar || "",
      unread: 0,
      ownerId: g.ownerId,
      announcement: (g as any).announcement || "",
    }));

    return [...privateRooms, ...groupRooms];
  }

  async getPrivateHistory(userId: number, friendId: number, page: number, pageSize: number) {
    const where = {
      OR: [
        { senderId: userId, receiverId: friendId },
        { senderId: friendId, receiverId: userId },
      ],
    };

    const [list, total] = await Promise.all([
      this.prisma.sysChatMessage.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { sendTime: "asc" },
      }),
      this.prisma.sysChatMessage.count({ where }),
    ]);

    return { items: list, total };
  }

  async getGroupHistory(userId: number, groupId: number, page: number, pageSize: number) {
    // 仅群成员可查看群历史
    await this.assertMember(groupId, userId);

    const where = { groupId };
    const [list, total] = await Promise.all([
      this.prisma.sysChatGroupMessage.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { sendTime: "asc" },
      }),
      this.prisma.sysChatGroupMessage.count({ where }),
    ]);

    return { items: list, total };
  }

  async savePrivateMessage(senderId: number, receiverId: number, content: string, msgType = 1) {
    // 校验接收者存在(且同租户：findFirst 经拦截器注入 tenantId，跨租户接收者返回 null)
    const receiver = await this.prisma.sysUser.findFirst({
      where: { id: receiverId, deleted: 0 },
      select: { id: true },
    });
    if (!receiver) {
      throw new NotFoundException("接收者不存在");
    }

    const sender = await this.prisma.sysUser.findUnique({
      where: { id: senderId },
      select: { nickname: true, username: true, avatar: true },
    });

    return this.prisma.sysChatMessage.create({
      data: {
        senderId,
        senderName: sender?.nickname || sender?.username || "Unknown",
        senderAvatar: sender?.avatar || "",
        receiverId,
        content,
        msgType,
        isRead: 0,
      },
    });
  }

  async saveGroupMessage(senderId: number, groupId: number, content: string, msgType = 1) {
    // 仅群成员可发言
    await this.assertMember(groupId, senderId);

    const sender = await this.prisma.sysUser.findUnique({
      where: { id: senderId },
      select: { nickname: true, username: true, avatar: true },
    });

    return this.prisma.sysChatGroupMessage.create({
      data: {
        groupId,
        senderId,
        senderName: sender?.nickname || sender?.username || "Unknown",
        senderAvatar: sender?.avatar || "",
        content,
        msgType,
      },
    });
  }

  async createGroup(name: string, ownerId: number, memberIds: number[]) {
    const group = await this.prisma.sysChatGroup.create({
      data: {
        name,
        ownerId,
        status: 1,
      },
    });

    const allMembers = Array.from(new Set([ownerId, ...memberIds]));
    // tenantId 由 Prisma 拦截器按当前租户自动注入(createMany)
    const memberData = allMembers.map((uid) => ({
      groupId: group.id,
      userId: uid,
      role: uid === ownerId ? 2 : 0,
    }));

    await this.prisma.sysChatGroupMember.createMany({
      data: memberData,
    });

    return group;
  }

  async getGroupMembers(groupId: number, requesterId?: number) {
    // 经控制器调用时传入 requesterId 做成员校验；网关内部广播调用时不传(需要全体成员)
    if (requesterId !== undefined) {
      await this.assertMember(groupId, requesterId);
    }

    const members = await this.prisma.sysChatGroupMember.findMany({
      where: { groupId },
    });

    const userIds = members.map((m) => m.userId);
    const users = await this.prisma.sysUser.findMany({
      where: { id: { in: userIds }, deleted: 0 },
      select: { id: true, username: true, nickname: true, avatar: true },
      __skipDataScope: true,
    } as any);

    return members.map((m) => {
      const u = users.find((x) => x.id === m.userId);
      return {
        userId: m.userId,
        nickname: m.nickname || u?.nickname || u?.username || "Unknown",
        avatar: u?.avatar || "",
        role: m.role,
        muted: m.muted,
      };
    });
  }

  // 检查是否被拉黑或拉黑对方
  async checkBlocked(userId: number, targetId: number): Promise<boolean> {
    const block = await this.prisma.sysUserBlacklist.findFirst({
      where: {
        OR: [
          { userId, blockedUserId: targetId },
          { userId: targetId, blockedUserId: userId },
        ],
      },
    });
    return !!block;
  }

  // 检查是否被禁言
  async checkMuted(groupId: number, userId: number): Promise<boolean> {
    const member = await this.prisma.sysChatGroupMember.findFirst({
      where: { groupId, userId },
    });
    return member?.muted === 1;
  }

  // 标记消息为已读
  async markAsRead(userId: number, senderId: number) {
    return this.prisma.sysChatMessage.updateMany({
      where: { senderId, receiverId: userId, isRead: 0 },
      data: { isRead: 1 },
    });
  }

  // 查询未读聊天消息总数
  async getUnreadCount(userId: number) {
    const count = await this.prisma.sysChatMessage.count({
      where: { receiverId: userId, isRead: 0 },
    });
    return { count };
  }

  // 检查好友是否在线
  isOnline(userId: number): boolean {
    try {
      const { ChatGateway } = require("./chat.gateway");
      return ChatGateway.clients.has(userId);
    } catch (e) {
      return false;
    }
  }

  // 清空聊天记录
  async clearChatHistory(userId: number, targetId: number) {
    return this.prisma.sysChatMessage.deleteMany({
      where: {
        OR: [
          { senderId: userId, receiverId: targetId },
          { senderId: targetId, receiverId: userId },
        ],
      },
    });
  }

  // 拉黑好友
  async blockUser(userId: number, targetId: number) {
    if (userId === targetId) {
      throw new BadRequestException("不能拉黑自己");
    }
    const exist = await this.prisma.sysUserBlacklist.findUnique({
      where: { userId_blockedUserId: { userId, blockedUserId: targetId } },
    });
    if (exist) return { success: true };

    await this.prisma.sysUserBlacklist.create({
      data: { userId, blockedUserId: targetId },
    });
    return { success: true };
  }

  // 移出黑名单
  async unblockUser(userId: number, targetId: number) {
    await this.prisma.sysUserBlacklist.deleteMany({
      where: { userId, blockedUserId: targetId },
    });
    return { success: true };
  }

  // 获取黑名单列表
  async getBlacklist(userId: number) {
    const list = await this.prisma.sysUserBlacklist.findMany({
      where: { userId },
    });
    const blockedUserIds = list.map((item) => item.blockedUserId);
    return this.prisma.sysUser.findMany({
      where: { id: { in: blockedUserIds }, deleted: 0 },
      select: { id: true, username: true, nickname: true, avatar: true },
      __skipDataScope: true,
    } as any);
  }

  // 检查是否被对方拉黑
  async isBlocked(userId: number, targetId: number) {
    const blocked = await this.prisma.sysUserBlacklist.findUnique({
      where: { userId_blockedUserId: { userId: targetId, blockedUserId: userId } },
    });
    return { blocked: !!blocked };
  }

  // 辅助权限校验：校验操作者在群里的身份
  private async getGroupMemberRole(groupId: number, userId: number): Promise<number> {
    const member = await this.prisma.sysChatGroupMember.findFirst({
      where: { groupId, userId },
    });
    if (!member) throw new ForbiddenException("您不是该群成员");
    return member.role; // 0普通 1管理员 2群主
  }

  // 更新群聊信息
  async updateGroup(userId: number, groupId: number, name?: string, announcement?: string) {
    const role = await this.getGroupMemberRole(groupId, userId);
    if (role < 1) throw new ForbiddenException("只有群主或管理员有权修改群信息");

    const data: any = {};
    if (name) data.name = name;
    if (announcement !== undefined) data.announcement = announcement;

    return this.prisma.sysChatGroup.update({
      where: { id: groupId },
      data,
    });
  }

  // 解散群聊
  async dissolveGroup(userId: number, groupId: number) {
    const group = await this.prisma.sysChatGroup.findUnique({ where: { id: groupId } });
    if (!group) throw new NotFoundException("该群聊不存在");
    if (group.ownerId !== userId) throw new ForbiddenException("只有群主有权解散群聊");

    // 级联清理成员与消息记录
    await this.prisma.sysChatGroupMember.deleteMany({ where: { groupId } });
    await this.prisma.sysChatGroupMessage.deleteMany({ where: { groupId } });
    return this.prisma.sysChatGroup.delete({ where: { id: groupId } });
  }

  // 退群
  async quitGroup(userId: number, groupId: number) {
    const group = await this.prisma.sysChatGroup.findUnique({ where: { id: groupId } });
    if (!group) throw new NotFoundException("该群聊不存在");
    if (group.ownerId === userId) {
      throw new BadRequestException("群主不能直接退群，请先转移群主身份或解散群聊");
    }

    await this.prisma.sysChatGroupMember.deleteMany({
      where: { groupId, userId },
    });
    return { success: true };
  }

  // 邀请群成员
  async addGroupMembers(userId: number, groupId: number, memberIds: number[]) {
    await this.assertMember(groupId, userId);

    const existingMembers = await this.prisma.sysChatGroupMember.findMany({
      where: { groupId },
      select: { userId: true },
    });
    const existingUserIds = new Set(existingMembers.map((m) => m.userId));
    
    // 排除已在群的人
    const newMemberIds = Array.from(new Set(memberIds)).filter((uid) => !existingUserIds.has(uid));
    if (newMemberIds.length === 0) return { success: true };

    const memberData = newMemberIds.map((uid) => ({
      groupId,
      userId: uid,
      role: 0,
    }));

    await this.prisma.sysChatGroupMember.createMany({
      data: memberData,
    });
    return { success: true };
  }

  // 移除群成员
  async removeGroupMember(userId: number, groupId: number, memberId: number) {
    const myRole = await this.getGroupMemberRole(groupId, userId);
    const targetRole = await this.getGroupMemberRole(groupId, memberId);

    if (userId === memberId) {
      throw new BadRequestException("不能踢出自己，请使用退群接口");
    }

    // 校验踢人权限：只有群主可以踢管理员/成员，管理员只能踢成员，成员不能踢人
    if (myRole === 0) {
      throw new ForbiddenException("普通成员无权踢人");
    }
    if (myRole === 1 && targetRole >= 1) {
      throw new ForbiddenException("管理员无权踢出群主或其他管理员");
    }

    await this.prisma.sysChatGroupMember.deleteMany({
      where: { groupId, userId: memberId },
    });
    return { success: true };
  }

  // 设置群管理员
  async setGroupAdmin(userId: number, groupId: number, memberId: number, enable: boolean) {
    const group = await this.prisma.sysChatGroup.findUnique({ where: { id: groupId } });
    if (!group) throw new NotFoundException("该群聊不存在");
    if (group.ownerId !== userId) throw new ForbiddenException("只有群主有权设置管理员");
    if (userId === memberId) throw new BadRequestException("群主不能设置为管理员");

    await this.getGroupMemberRole(groupId, memberId); // 检查对方是否在群

    await this.prisma.sysChatGroupMember.updateMany({
      where: { groupId, userId: memberId },
      data: { role: enable ? 1 : 0 },
    });
    return { success: true };
  }

  // 禁言/取消禁言群成员
  async setGroupMuted(userId: number, groupId: number, memberId: number, muted: boolean) {
    const myRole = await this.getGroupMemberRole(groupId, userId);
    const targetRole = await this.getGroupMemberRole(groupId, memberId);

    if (myRole === 0) throw new ForbiddenException("普通群员无权设置禁言");
    if (myRole === 1 && targetRole >= 1) {
      throw new ForbiddenException("管理员无权禁言群主或其他管理员");
    }

    await this.prisma.sysChatGroupMember.updateMany({
      where: { groupId, userId: memberId },
      data: { muted: muted ? 1 : 0 },
    });
    return { success: true };
  }

  // 转移群主
  async transferGroupOwner(userId: number, groupId: number, newOwnerId: number) {
    const group = await this.prisma.sysChatGroup.findUnique({ where: { id: groupId } });
    if (!group) throw new NotFoundException("该群聊不存在");
    if (group.ownerId !== userId) throw new ForbiddenException("只有群主有权转移群主身份");

    await this.getGroupMemberRole(groupId, newOwnerId); // 检查对方是否在群

    await this.prisma.$transaction([
      this.prisma.sysChatGroup.update({
        where: { id: groupId },
        data: { ownerId: newOwnerId },
      }),
      // 原群主降为普通成员
      this.prisma.sysChatGroupMember.updateMany({
        where: { groupId, userId },
        data: { role: 0 },
      }),
      // 新群主设为群主角色
      this.prisma.sysChatGroupMember.updateMany({
        where: { groupId, userId: newOwnerId },
        data: { role: 2 },
      }),
    ]);

    return { success: true };
  }

  // HTTP 单聊发送
  async sendPrivateMessageHttp(senderId: number, receiverId: number, content: string, msgType = 1) {
    const isBlocked = await this.checkBlocked(senderId, receiverId);
    if (isBlocked) {
      throw new ForbiddenException("您已被对方拉黑或您已拉黑对方");
    }

    const msg = await this.savePrivateMessage(senderId, receiverId, content, msgType);
    
    // 异步触发 WebSocket 实时推送
    try {
      const { ChatGateway } = require("./chat.gateway");
      ChatGateway.sendToUser(receiverId, "private_msg", msg);
      ChatGateway.sendToUser(senderId, "private_msg", msg);
    } catch (e) {}

    return msg;
  }

  // HTTP 群聊发送
  async sendGroupMessageHttp(senderId: number, groupId: number, content: string, msgType = 1) {
    const isMuted = await this.checkMuted(groupId, senderId);
    if (isMuted) {
      throw new ForbiddenException("您已被群主或管理员禁言");
    }

    const msg = await this.saveGroupMessage(senderId, groupId, content, msgType);

    // 异步广播给其他群成员
    try {
      const { ChatGateway } = require("./chat.gateway");
      const members = await this.getGroupMembers(groupId);
      for (const member of members) {
        ChatGateway.sendToUser(member.userId, "group_msg", msg);
      }
    } catch (e) {}

    return msg;
  }
}
