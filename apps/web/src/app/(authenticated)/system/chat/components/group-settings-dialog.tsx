"use client"

import { useState } from "react"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { sysChatApi, sysUserApi } from "@/lib/api"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Shield,
  VolumeX,
  Volume2,
  Trash2,
  LogOut,
  UserPlus,
  Crown,
  UserCheck,
  UserX,
} from "lucide-react"

interface GroupSettingsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  groupId: number
  groupName: string
  groupAnnouncement: string
  currentUserId: number
  ownerId: number
  onDissolved: () => void
  onQuit: () => void
}

export function GroupSettingsDialog({
  open,
  onOpenChange,
  groupId,
  groupName,
  groupAnnouncement,
  currentUserId,
  ownerId,
  onDissolved,
  onQuit,
}: GroupSettingsDialogProps) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()

  // 状态
  const [nameInput, setNameInput] = useState(groupName)
  const [announceInput, setAnnounceInput] = useState(groupAnnouncement)
  const [inviteOpen, setInviteOpen] = useState(false)
  const [selectedInviteIds, setSelectedInviteIds] = useState<number[]>([])

  // 同步属性
  useState(() => {
    setNameInput(groupName)
    setAnnounceInput(groupAnnouncement)
  })

  // 1. 获取群成员
  const { data: members = [], refetch: refetchMembers } = useQuery<any[]>({
    queryKey: ["group-members", groupId],
    queryFn: () => sysChatApi.groupMembers(groupId),
    enabled: open && !!groupId,
  })

  // 2. 获取系统所有用户（供邀请用）
  const { data: usersData } = useQuery({
    queryKey: ["sys-users-all-chat"],
    queryFn: () => sysUserApi.list({ page: 1, pageSize: 100 }),
    enabled: inviteOpen,
  })
  const systemUsers = usersData?.items || usersData?.data?.items || []

  // 判断当前用户角色
  const myMemberInfo = members.find((m) => m.userId === currentUserId)
  const isOwner = currentUserId === ownerId
  const isAdmin = myMemberInfo?.role === 1 || isOwner

  // Mutations
  const updateGroupMutation = useMutation({
    mutationFn: (data: { name?: string; announcement?: string }) =>
      sysChatApi.updateGroup(groupId, data),
    onSuccess: () => {
      toast.success(t("system.chat.msg.updateSuccess"))
      queryClient.invalidateQueries({ queryKey: ["chat-rooms"] })
    },
    onError: () => toast.error(t("system.chat.msg.updateFail")),
  })

  const dissolveGroupMutation = useMutation({
    mutationFn: () => sysChatApi.dissolveGroup(groupId),
    onSuccess: () => {
      toast.success(t("system.chat.msg.dissolveSuccess"))
      onOpenChange(false)
      onDissolved()
    },
    onError: () => toast.error(t("system.chat.msg.dissolveFail")),
  })

  const quitGroupMutation = useMutation({
    mutationFn: () => sysChatApi.quitGroup(groupId),
    onSuccess: () => {
      toast.success(t("system.chat.msg.quitSuccess"))
      onOpenChange(false)
      onQuit()
    },
    onError: () => toast.error(t("system.chat.msg.quitFail")),
  })

  const kickMemberMutation = useMutation({
    mutationFn: (memberId: number) =>
      sysChatApi.removeGroupMember(groupId, memberId),
    onSuccess: () => {
      toast.success(t("system.chat.msg.memberRemoved"))
      refetchMembers()
    },
    onError: () => toast.error(t("system.chat.msg.removeFail")),
  })

  const muteMemberMutation = useMutation({
    mutationFn: ({ memberId, muted }: { memberId: number; muted: boolean }) =>
      sysChatApi.setGroupMuted(groupId, memberId, muted),
    onSuccess: () => {
      toast.success(t("system.chat.msg.muteSuccess"))
      refetchMembers()
    },
  })

  const setAdminMutation = useMutation({
    mutationFn: ({ memberId, enable }: { memberId: number; enable: boolean }) =>
      sysChatApi.setGroupAdmin(groupId, memberId, enable),
    onSuccess: () => {
      toast.success(t("system.chat.msg.adminSuccess"))
      refetchMembers()
    },
  })

  const transferOwnerMutation = useMutation({
    mutationFn: (newOwnerId: number) =>
      sysChatApi.transferGroupOwner(groupId, newOwnerId),
    onSuccess: () => {
      toast.success(t("system.chat.msg.ownerTransferred"))
      onOpenChange(false)
      onQuit() // 转移群主后，局部刷新聊天会话
    },
    onError: () => toast.error(t("system.chat.msg.transferFail")),
  })

  const inviteMembersMutation = useMutation({
    mutationFn: (memberIds: number[]) =>
      sysChatApi.addGroupMembers(groupId, memberIds),
    onSuccess: () => {
      toast.success(t("system.chat.msg.inviteSuccess"))
      setInviteOpen(false)
      setSelectedInviteIds([])
      refetchMembers()
    },
    onError: () => toast.error(t("system.chat.msg.inviteFail")),
  })

  const handleSaveInfo = () => {
    updateGroupMutation.mutate({
      name: nameInput,
      announcement: announceInput,
    })
  }

  // 邀请过滤（排除已经是群成员的人）
  const memberUserIds = new Set(members.map((m) => m.userId))
  const inviteableUsers = systemUsers.filter((u: any) => !memberUserIds.has(u.id) && u.id !== currentUserId)

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[500px] max-h-[85vh] flex flex-col p-5">
          <DialogHeader className="shrink-0 border-b pb-3">
            <DialogTitle>{t("system.chat.settings")}</DialogTitle>
            <DialogDescription>{t("system.chat.settingsDesc")}</DialogDescription>
          </DialogHeader>

          <ScrollArea className="flex-grow pr-1 mt-2">
            <div className="space-y-4 pb-4">
              {/* 群名称与群公告 */}
              <div className="space-y-3">
                <div>
                  <Label>{t("system.chat.groupName")}</Label>
                  <div className="flex gap-2 mt-1">
                    <Input
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      disabled={!isAdmin}
                      className="h-9"
                    />
                    {isAdmin && (
                      <Button onClick={handleSaveInfo} size="sm" variant="outline">
                        {t("common.actions.save")}
                      </Button>
                    )}
                  </div>
                </div>
                <div>
                  <Label>{t("system.chat.announcement")}</Label>
                  <Input
                    value={announceInput}
                    onChange={(e) => setAnnounceInput(e.target.value)}
                    disabled={!isAdmin}
                    className="mt-1 h-9"
                    placeholder={t("system.chat.noAnnouncement")}
                  />
                </div>
              </div>

              {/* 成员管理标题 */}
              <div className="flex items-center justify-between border-t pt-4">
                <span className="text-sm font-semibold flex items-center gap-1.5">
                  {t("system.chat.members")} ({members.length})
                </span>
                <Button size="sm" variant="outline" onClick={() => setInviteOpen(true)}>
                  <UserPlus className="h-4 w-4 mr-1.5 text-primary" />
                  {t("system.chat.invite")}
                </Button>
              </div>

              {/* 成员列表 */}
              <div className="space-y-2 mt-2">
                {members.map((member) => {
                  const isMemberSelf = member.userId === currentUserId
                  const isMemberOwner = member.role === 2
                  const isMemberAdmin = member.role === 1

                  return (
                    <div
                      key={member.userId}
                      className="flex items-center justify-between p-2 rounded-lg hover:bg-muted/40 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <Avatar className="h-8 w-8">
                          {member.avatar && <AvatarImage src={member.avatar} />}
                          <AvatarFallback className="text-xs bg-primary/10 text-primary">
                            {member.nickname?.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col">
                          <span className="text-sm font-medium flex items-center gap-1">
                            {member.nickname}
                            {isMemberOwner && <Crown className="h-3.5 w-3.5 text-yellow-500 fill-yellow-500" />}
                            {isMemberAdmin && <Shield className="h-3.5 w-3.5 text-blue-500" />}
                          </span>
                        </div>
                      </div>

                      {/* 动作区 */}
                      {!isMemberSelf && !isMemberOwner && (
                        <div className="flex items-center gap-1">
                          {/* 禁言控制 */}
                          {isAdmin && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-muted-foreground"
                              onClick={() =>
                                muteMemberMutation.mutate({
                                  memberId: member.userId,
                                  muted: !member.muted,
                                })
                              }
                            >
                              {member.muted ? (
                                <VolumeX className="h-4 w-4 text-destructive" />
                              ) : (
                                <Volume2 className="h-4 w-4" />
                              )}
                            </Button>
                          )}

                          {/* 管理员设置 */}
                          {isOwner && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-muted-foreground"
                              onClick={() =>
                                setAdminMutation.mutate({
                                  memberId: member.userId,
                                  enable: !isMemberAdmin,
                                })
                              }
                            >
                              {isMemberAdmin ? (
                                <UserX className="h-4 w-4 text-blue-600" />
                              ) : (
                                <UserCheck className="h-4 w-4" />
                              )}
                            </Button>
                          )}

                          {/* 转移群主 */}
                          {isOwner && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-yellow-600 hover:text-yellow-700"
                              onClick={() => {
                                if (window.confirm(t("system.chat.confirm.transferOwner"))) {
                                  transferOwnerMutation.mutate(member.userId)
                                }
                              }}
                            >
                              <Crown className="h-4 w-4" />
                            </Button>
                          )}

                          {/* 踢人 */}
                          {(isOwner || (isAdmin && !isMemberAdmin)) && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-destructive hover:bg-destructive/10"
                              onClick={() => {
                                if (window.confirm(t("system.chat.confirm.kickMember"))) {
                                  kickMemberMutation.mutate(member.userId)
                                }
                              }}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </ScrollArea>

          <DialogFooter className="border-t pt-3 shrink-0 flex items-center justify-between">
            {isOwner ? (
              <Button
                variant="destructive"
                className="w-full sm:w-auto"
                onClick={() => {
                  if (window.confirm(t("system.chat.confirm.dissolveGroup"))) {
                    dissolveGroupMutation.mutate()
                  }
                }}
              >
                <Trash2 className="h-4 w-4 mr-1.5" />
                {t("system.chat.dissolve")}
              </Button>
            ) : (
              <Button
                variant="destructive"
                className="w-full sm:w-auto"
                onClick={() => {
                  if (window.confirm(t("system.chat.confirm.quitGroup"))) {
                    quitGroupMutation.mutate()
                  }
                }}
              >
                <LogOut className="h-4 w-4 mr-1.5" />
                {t("system.chat.quit")}
              </Button>
            )}
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              {t("common.actions.close")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 邀请成员 Dialog */}
      <Dialog open={inviteOpen} onOpenChange={setInviteOpen}>
        <DialogContent className="sm:max-w-[400px] max-h-[70vh] flex flex-col p-4">
          <DialogHeader>
            <DialogTitle>{t("system.chat.inviteTitle")}</DialogTitle>
          </DialogHeader>

          <ScrollArea className="flex-grow pr-1 my-2 border rounded-md p-2">
            {inviteableUsers.length === 0 ? (
              <div className="py-8 text-center text-muted-foreground text-sm">
                {t("system.chat.noInviteable")}
              </div>
            ) : (
              <div className="space-y-3">
                {inviteableUsers.map((user: any) => (
                  <div key={user.id} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Avatar className="h-7 w-7">
                        {user.avatar && <AvatarImage src={user.avatar} />}
                        <AvatarFallback className="text-xs bg-primary/10 text-primary">
                          {user.username.charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-sm font-medium">{user.nickname || user.username}</span>
                    </div>
                    <Checkbox
                      checked={selectedInviteIds.includes(user.id)}
                      onCheckedChange={(checked) => {
                        setSelectedInviteIds((prev) =>
                          checked ? [...prev, user.id] : prev.filter((id) => id !== user.id)
                        )
                      }}
                    />
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>

          <DialogFooter>
            <Button variant="outline" onClick={() => setInviteOpen(false)}>
              {t("common.actions.cancel")}
            </Button>
            <Button
              disabled={selectedInviteIds.length === 0 || inviteMembersMutation.isPending}
              onClick={() => inviteMembersMutation.mutate(selectedInviteIds)}
            >
              {t("system.chat.confirmInvite")} ({selectedInviteIds.length})
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
