import { api, unwrap } from '@/lib/api-client'

export const sysChatApi = {
  /** 获取当前用户的所有会话（私聊 + 群聊） */
  rooms: () =>
    api.get('/api/sys/chat/rooms').then(unwrap),
  /** 获取私聊历史消息 */
  privateHistory: (friendId: number, params?: Record<string, unknown>) =>
    api.get(`/api/sys/chat/private/${friendId}/history`, { params }).then(unwrap),
  /** 获取群聊历史消息 */
  groupHistory: (groupId: number, params?: Record<string, unknown>) =>
    api.get(`/api/sys/chat/group/${groupId}/history`, { params }).then(unwrap),
  /** 获取群成员列表 */
  groupMembers: (groupId: number) =>
    api.get(`/api/sys/chat/group/${groupId}/members`).then(unwrap),
  /** 创建群聊 */
  createGroup: (data: { name: string; memberIds: number[] }) =>
    api.post('/api/sys/chat/group', data).then(unwrap),
  /** HTTP 发送私聊消息 */
  sendPrivate: (data: { receiverId: number; content: string; msgType?: number }) =>
    api.post('/api/sys/chat/send', data).then(unwrap),
  /** HTTP 发送群聊消息 */
  sendGroup: (groupId: number, data: { content: string; msgType?: number }) =>
    api.post(`/api/sys/chat/group/${groupId}/message`, data).then(unwrap),
  /** 标记好友来信已读 */
  markAsRead: (senderId: number) =>
    api.post(`/api/sys/chat/read/${senderId}`).then(unwrap),
  /** 清空单聊聊天记录 */
  clearHistory: (targetId: number) =>
    api.delete(`/api/sys/chat/clear/${targetId}`).then(unwrap),
  /** 拉黑好友 */
  block: (targetId: number) =>
    api.post(`/api/sys/chat/block/${targetId}`).then(unwrap),
  /** 移出黑名单 */
  unblock: (targetId: number) =>
    api.delete(`/api/sys/chat/block/${targetId}`).then(unwrap),
  /** 获取黑名单列表 */
  getBlacklist: () =>
    api.get('/api/sys/chat/blacklist').then(unwrap),
  /** 检查自己是否被对方拉黑 */
  isBlocked: (targetId: number) =>
    api.get(`/api/sys/chat/blocked/${targetId}`).then(unwrap),
  /** 修改群名与公告 */
  updateGroup: (groupId: number, data: { name?: string; announcement?: string }) =>
    api.put(`/api/sys/chat/group/${groupId}`, data).then(unwrap),
  /** 解散群聊 */
  dissolveGroup: (groupId: number) =>
    api.delete(`/api/sys/chat/group/${groupId}`).then(unwrap),
  /** 退群 */
  quitGroup: (groupId: number) =>
    api.post(`/api/sys/chat/group/${groupId}/quit`).then(unwrap),
  /** 邀请群成员 */
  addGroupMembers: (groupId: number, memberIds: number[]) =>
    api.post(`/api/sys/chat/group/${groupId}/members`, { memberIds }).then(unwrap),
  /** 踢出群成员 */
  removeGroupMember: (groupId: number, memberId: number) =>
    api.delete(`/api/sys/chat/group/${groupId}/members/${memberId}`).then(unwrap),
  /** 设置群管理员 */
  setGroupAdmin: (groupId: number, memberId: number, enable: boolean) =>
    api.post(`/api/sys/chat/group/${groupId}/admin/${memberId}`, { enable }).then(unwrap),
  /** 对群成员禁言控制 */
  setGroupMuted: (groupId: number, memberId: number, muted: boolean) =>
    api.post(`/api/sys/chat/group/${groupId}/mute/${memberId}`, { muted }).then(unwrap),
  /** 转移群主 */
  transferGroupOwner: (groupId: number, newOwnerId: number) =>
    api.post(`/api/sys/chat/group/${groupId}/transfer/${newOwnerId}`).then(unwrap),
}
