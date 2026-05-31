"use client"

import { useState, useCallback, useRef, useEffect, useMemo } from "react"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { sysChatApi } from "@/lib/api"
import { useCurrentPageMeta } from "@/hooks/use-current-page-meta"
import { SectionPageLayout } from "@/components/layout/components/section-page-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog"
import {
  MessageSquare,
  Users,
  Send,
  Plus,
  Search,
  Hash,
  User,
  Loader2,
  Settings,
  Trash2,
  UserMinus,
  UserCheck,
} from "lucide-react"
import { toast } from "sonner"
import { cn } from "@/lib/utils"
import { GroupSettingsDialog } from "./components/group-settings-dialog"

interface ChatRoom {
  id: string
  type: "private" | "group"
  targetId: number
  name: string
  avatar: string
  unread: number
  ownerId?: number
  announcement?: string
}

interface ChatMessage {
  id: number
  senderId: number
  senderName: string
  senderAvatar: string
  receiverId?: number
  groupId?: number
  content: string
  msgType: number
  sendTime: string
}

export default function ChatPage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const messageEndRef = useRef<HTMLDivElement>(null)
  const wsRef = useRef<WebSocket | null>(null)

  // 状态
  const [selectedRoom, setSelectedRoom] = useState<ChatRoom | null>(null)
  const [messageInput, setMessageInput] = useState("")
  const [searchTerm, setSearchTerm] = useState("")
  const [localMessages, setLocalMessages] = useState<ChatMessage[]>([])
  const [createGroupOpen, setCreateGroupOpen] = useState(false)
  const [newGroupName, setNewGroupName] = useState("")
  const [connected, setConnected] = useState(false)
  const [groupSettingsOpen, setGroupSettingsOpen] = useState(false)

  // Page title & actions
  const { icon: PageIcon } = useCurrentPageMeta()

  // 当前登录用户 ID
  const currentUserId = useMemo(() => {
    if (typeof window !== "undefined") {
      return Number(window.localStorage.getItem("uid")) || 0
    }
    return 0
  }, [])

  // 1. 获取会话列表
  const { data: rooms = [], isLoading: roomsLoading } = useQuery<ChatRoom[]>({
    queryKey: ["chat-rooms"],
    queryFn: () => sysChatApi.rooms(),
  })

  // 获取是否被拉黑
  const { data: blockedData, refetch: refetchBlocked } = useQuery({
    queryKey: ["chat-blocked", selectedRoom?.targetId],
    queryFn: () => {
      if (!selectedRoom || selectedRoom.type !== "private") return { blocked: false }
      return sysChatApi.isBlocked(selectedRoom.targetId)
    },
    enabled: !!selectedRoom && selectedRoom.type === "private",
  })
  const isBlocked = blockedData?.blocked || false

  // 2. 获取历史消息
  const { data: historyData, isLoading: historyLoading } = useQuery({
    queryKey: ["chat-history", selectedRoom?.id],
    queryFn: () => {
      if (!selectedRoom) return null
      if (selectedRoom.type === "private") {
        return sysChatApi.privateHistory(selectedRoom.targetId)
      } else {
        return sysChatApi.groupHistory(selectedRoom.targetId)
      }
    },
    enabled: !!selectedRoom,
  })

  const historyMessages: ChatMessage[] = historyData?.items || []

  // 合并历史和实时消息
  const allMessages = useMemo(() => {
    const historyIds = new Set(historyMessages.map((m) => m.id))
    const localOnly = localMessages.filter((m) => !historyIds.has(m.id))
    return [...historyMessages, ...localOnly]
  }, [historyMessages, localMessages])

  // 3. WebSocket 连接
  useEffect(() => {
    if (typeof window === "undefined") return
    const token = window.localStorage.getItem("token")
    if (!token) return

    // 开发环境检测
    const isLocalDev = process.env.NODE_ENV === 'development'

    // WebSocket 协议：开发环境强制 ws，生产环境根据页面协议
    const protocol = isLocalDev
      ? "ws:"
      : (window.location.protocol === "https:" ? "wss:" : "ws:")

    // WebSocket Host：开发环境用环境变量或默认 localhost:4000
    const wsHost = isLocalDev
      ? (process.env.NEXT_PUBLIC_WS_HOST || "localhost:4000")
      : window.location.host

    const wsUrl = `${protocol}//${wsHost}/chat?token=${token}`

    try {
      const ws = new WebSocket(wsUrl)
      wsRef.current = ws

      ws.onopen = () => {
        setConnected(true)
        // 心跳保活：每 30 秒发一次 ping
        const pingTimer = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ event: "ping", data: "ping" }))
          }
        }, 30000)
        ;(ws as any)._pingTimer = pingTimer
      }

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          if (data.event === "private_msg" || data.event === "group_msg") {
            const msg = data.data as ChatMessage
            setLocalMessages((prev) => {
              // 去重
              if (prev.some((m) => m.id === msg.id)) return prev
              return [...prev, msg]
            })
          } else if (data.event === "notice") {
            // 收到新公告通知
            toast.info(`📢 ${data.data?.title || "新公告"}`)
            queryClient.invalidateQueries({ queryKey: ["unread-notice-count"] })
          } else if (data.event === "unread") {
            // 未读计数更新（通知 + 聊天）
            queryClient.invalidateQueries({ queryKey: ["unread-notice-count"] })
            queryClient.invalidateQueries({ queryKey: ["chat-rooms"] })
          }
        } catch {
          // ignore
        }
      }

      ws.onclose = () => {
        clearInterval((ws as any)._pingTimer)
        setConnected(false)
      }

      ws.onerror = () => {
        setConnected(false)
      }

      return () => {
        clearInterval((ws as any)._pingTimer)
        ws.close()
        wsRef.current = null
      }
    } catch {
      // WebSocket 不可用时降级为 REST-only 模式
      setConnected(false)
    }
  }, [])

  // 当切换会话时清空本地消息，并对单聊未读消息进行已读标记和缓存刷新
  useEffect(() => {
    setLocalMessages([])
    if (selectedRoom && selectedRoom.unread > 0) {
      if (selectedRoom.type === "private") {
        sysChatApi.markAsRead(selectedRoom.targetId).then(() => {
          queryClient.invalidateQueries({ queryKey: ["chat-rooms"] })
          queryClient.invalidateQueries({ queryKey: ["unread-notice-count"] })
        }).catch(() => {})
      }
    }
  }, [selectedRoom?.id, selectedRoom?.unread, queryClient])

  // 自动滚动到底部
  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [allMessages.length])

  // 发送消息
  const handleSendMessage = useCallback(() => {
    if (!messageInput.trim() || !selectedRoom) return

    const ws = wsRef.current
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      toast.error("WebSocket 连接断开，无法发送消息")
      return
    }

    if (selectedRoom.type === "private") {
      ws.send(
        JSON.stringify({
          event: "private_msg",
          data: JSON.stringify({
            receiverId: selectedRoom.targetId,
            content: messageInput.trim(),
          }),
        })
      )
    } else {
      ws.send(
        JSON.stringify({
          event: "group_msg",
          data: JSON.stringify({
            groupId: selectedRoom.targetId,
            content: messageInput.trim(),
          }),
        })
      )
    }

    setMessageInput("")
  }, [messageInput, selectedRoom])

  // 拉黑/解除拉黑好友
  const handleBlockToggle = useCallback(async () => {
    if (!selectedRoom) return
    try {
      if (isBlocked) {
        await sysChatApi.unblock(selectedRoom.targetId)
        toast.success(t("已移出黑名单"))
      } else {
        await sysChatApi.block(selectedRoom.targetId)
        toast.success(t("已拉黑好友"))
      }
      refetchBlocked()
    } catch {
      toast.error(t("操作失败"))
    }
  }, [selectedRoom, isBlocked, refetchBlocked, t])

  // 清空聊天记录
  const handleClearHistory = useCallback(async () => {
    if (!selectedRoom) return
    if (!window.confirm(t("确定要清空与该好友的聊天记录吗？"))) return
    try {
      await sysChatApi.clearHistory(selectedRoom.targetId)
      toast.success(t("已清空聊天记录"))
      setLocalMessages([])
      queryClient.invalidateQueries({ queryKey: ["chat-history", selectedRoom.id] })
    } catch {
      toast.error(t("清空失败"))
    }
  }, [selectedRoom, queryClient, t])

  // 创建群聊
  const createGroupMutation = useMutation({
    mutationFn: (data: { name: string; memberIds: number[] }) =>
      sysChatApi.createGroup(data),
    onSuccess: () => {
      toast.success("群聊创建成功")
      setCreateGroupOpen(false)
      setNewGroupName("")
      queryClient.invalidateQueries({ queryKey: ["chat-rooms"] })
    },
    onError: () => toast.error("群聊创建失败"),
  })

  // 过滤会话列表
  const filteredRooms = useMemo(() => {
    if (!searchTerm) return rooms
    return rooms.filter((r) =>
      r.name.toLowerCase().includes(searchTerm.toLowerCase())
    )
  }, [rooms, searchTerm])

  // 获取头像初始字母
  const getInitial = (name: string) =>
    name ? name.charAt(0).toUpperCase() : "?"

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title icon={PageIcon}>
        即时通讯
        <Badge
          variant={connected ? "default" : "secondary"}
          className={cn(
            "ml-2 text-xs",
            connected
              ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
              : ""
          )}
        >
          {connected ? "已连接" : "未连接"}
        </Badge>
      </SectionPageLayout.Title>
      <SectionPageLayout.Actions>
        <Button size="sm" onClick={() => setCreateGroupOpen(true)}>
          <Plus className="mr-1.5 h-4 w-4" />
          创建群聊
        </Button>
      </SectionPageLayout.Actions>
      <SectionPageLayout.Content>
        <div className="flex h-[calc(100vh-13rem)] rounded-lg border bg-card overflow-hidden">
        {/* 左侧：会话列表 */}
        <div className="w-72 shrink-0 border-r flex flex-col">
          {/* 搜索 */}
          <div className="p-3 border-b">
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="搜索会话..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 h-9"
              />
            </div>
          </div>

          {/* 会话列表 */}
          <ScrollArea className="flex-1">
            {roomsLoading ? (
              <div className="flex items-center justify-center h-32 text-muted-foreground">
                <Loader2 className="h-5 w-5 animate-spin mr-2" />
                加载中...
              </div>
            ) : filteredRooms.length === 0 ? (
              <div className="flex items-center justify-center h-32 text-muted-foreground text-sm">
                暂无会话
              </div>
            ) : (
              <div className="space-y-0.5 p-2">
                {filteredRooms.map((room) => (
                  <button
                    key={room.id}
                    onClick={() => setSelectedRoom(room)}
                    className={cn(
                      "w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-all hover:bg-muted/80",
                      selectedRoom?.id === room.id &&
                        "bg-primary/5 border border-primary/20 shadow-sm"
                    )}
                  >
                    <Avatar className="h-9 w-9 shrink-0">
                      {room.avatar && <AvatarImage src={room.avatar} />}
                      <AvatarFallback
                        className={cn(
                          "text-xs font-semibold",
                          room.type === "group"
                            ? "bg-violet-500/10 text-violet-600"
                            : "bg-sky-500/10 text-sky-600"
                        )}
                      >
                        {room.type === "group" ? (
                          <Hash className="h-4 w-4" />
                        ) : (
                          getInitial(room.name)
                        )}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1">
                        {room.type === "group" && (
                          <Users className="h-3 w-3 text-muted-foreground" />
                        )}
                        <span className="text-sm font-medium truncate">
                          {room.name}
                        </span>
                      </div>
                      <span className="text-xs text-muted-foreground">
                        {room.type === "private" ? "私聊" : "群聊"}
                      </span>
                    </div>
                    {room.unread > 0 && (
                      <Badge
                        variant="destructive"
                        className="h-5 min-w-5 flex items-center justify-center text-[10px] px-1"
                      >
                        {room.unread}
                      </Badge>
                    )}
                  </button>
                ))}
              </div>
            )}
          </ScrollArea>
        </div>

        {/* 右侧：聊天区域 */}
        <div className="flex-1 flex flex-col">
          {!selectedRoom ? (
            /* 未选择会话 */
            <div className="flex-1 flex items-center justify-center text-muted-foreground">
              <div className="text-center space-y-3">
                <MessageSquare className="h-16 w-16 mx-auto opacity-20" />
                <p className="text-lg font-medium">选择一个会话开始聊天</p>
                <p className="text-sm">从左侧列表选择私聊或群聊</p>
              </div>
            </div>
          ) : (
            <>
              {/* 聊天头 */}
              <div className="h-14 border-b flex items-center px-4 gap-3 shrink-0">
                <Avatar className="h-8 w-8">
                  <AvatarFallback
                    className={cn(
                      "text-xs font-semibold",
                      selectedRoom.type === "group"
                        ? "bg-violet-500/10 text-violet-600"
                        : "bg-sky-500/10 text-sky-600"
                    )}
                  >
                    {selectedRoom.type === "group" ? (
                      <Hash className="h-4 w-4" />
                    ) : (
                      getInitial(selectedRoom.name)
                    )}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-sm font-semibold">
                    {selectedRoom.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {selectedRoom.type === "private" ? t("私聊") : t("群聊")}
                  </p>
                </div>

                {selectedRoom.type === "group" ? (
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setGroupSettingsOpen(true)}
                    className="ml-auto"
                    title={t("群聊设置")}
                  >
                    <Settings className="h-4 w-4" />
                  </Button>
                ) : (
                  <div className="ml-auto flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={handleBlockToggle}
                      title={isBlocked ? t("移出黑名单") : t("拉黑好友")}
                      className={cn(isBlocked && "text-destructive hover:bg-destructive/10")}
                    >
                      {isBlocked ? <UserCheck className="h-4 w-4" /> : <UserMinus className="h-4 w-4" />}
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={handleClearHistory}
                      title={t("清空聊天记录")}
                      className="text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </div>

              {/* 消息区域 */}
              <ScrollArea className="flex-1 p-4">
                {historyLoading ? (
                  <div className="flex items-center justify-center h-32 text-muted-foreground">
                    <Loader2 className="h-5 w-5 animate-spin mr-2" />
                    加载消息中...
                  </div>
                ) : allMessages.length === 0 ? (
                  <div className="flex items-center justify-center h-32 text-muted-foreground text-sm">
                    暂无消息，发送第一条消息吧！
                  </div>
                ) : (
                  <div className="space-y-4">
                    {allMessages.map((msg) => {
                      const isSelf = msg.senderId === currentUserId
                      return (
                        <div
                          key={msg.id}
                          className={cn(
                            "flex gap-3",
                            isSelf && "flex-row-reverse"
                          )}
                        >
                          <Avatar className="h-8 w-8 shrink-0">
                            {msg.senderAvatar && (
                              <AvatarImage src={msg.senderAvatar} />
                            )}
                            <AvatarFallback className="text-xs bg-primary/10 text-primary">
                              {getInitial(msg.senderName || "")}
                            </AvatarFallback>
                          </Avatar>
                          <div
                            className={cn(
                              "max-w-[70%] space-y-1",
                              isSelf && "items-end"
                            )}
                          >
                            <div
                              className={cn(
                                "flex items-center gap-2 text-xs text-muted-foreground",
                                isSelf && "flex-row-reverse"
                              )}
                            >
                              <span className="font-medium">
                                {msg.senderName || "Unknown"}
                              </span>
                              <span>
                                {new Date(msg.sendTime).toLocaleString(
                                  "zh-CN",
                                  {
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  }
                                )}
                              </span>
                            </div>
                            <div
                              className={cn(
                                "rounded-2xl px-4 py-2 text-sm leading-relaxed shadow-sm",
                                isSelf
                                  ? "bg-primary text-primary-foreground rounded-tr-sm"
                                  : "bg-muted rounded-tl-sm"
                              )}
                            >
                              {msg.content}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                    <div ref={messageEndRef} />
                  </div>
                )}
              </ScrollArea>

              {/* 输入区域 */}
              <div className="border-t p-3 shrink-0">
                <div className="flex items-center gap-2">
                  <Input
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    placeholder="输入消息..."
                    className="flex-1"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault()
                        handleSendMessage()
                      }
                    }}
                  />
                  <Button
                    onClick={handleSendMessage}
                    disabled={!messageInput.trim() || !connected}
                    size="icon"
                    className="shrink-0"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* 创建群聊弹窗 */}
      <Dialog open={createGroupOpen} onOpenChange={setCreateGroupOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle>创建群聊</DialogTitle>
            <DialogDescription>
              输入群名称创建一个新的群聊
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <Input
              placeholder="群名称"
              value={newGroupName}
              onChange={(e) => setNewGroupName(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setCreateGroupOpen(false)}
            >
              取消
            </Button>
            <Button
              onClick={() =>
                createGroupMutation.mutate({
                  name: newGroupName,
                  memberIds: [],
                })
              }
              disabled={
                !newGroupName.trim() || createGroupMutation.isPending
              }
            >
              {createGroupMutation.isPending ? "创建中..." : "创建"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {selectedRoom && selectedRoom.type === "group" && (
        <GroupSettingsDialog
          open={groupSettingsOpen}
          onOpenChange={setGroupSettingsOpen}
          groupId={selectedRoom.targetId}
          groupName={selectedRoom.name}
          groupAnnouncement={selectedRoom.announcement || ""}
          currentUserId={currentUserId}
          ownerId={selectedRoom.ownerId || 0}
          onDissolved={() => {
            setSelectedRoom(null)
            queryClient.invalidateQueries({ queryKey: ["chat-rooms"] })
          }}
          onQuit={() => {
            setSelectedRoom(null)
            queryClient.invalidateQueries({ queryKey: ["chat-rooms"] })
          }}
        />
      )}
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
