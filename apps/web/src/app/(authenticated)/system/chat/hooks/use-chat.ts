"use client"

import { useState, useCallback, useRef, useEffect, useMemo } from "react"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { sysChatApi, sysFileApi } from "@/lib/api"
import { toast } from "sonner"
export interface ChatRoom {
  id: string
  type: "private" | "group"
  targetId: number
  name: string
  avatar: string
  unread: number
  ownerId?: number
  announcement?: string
}

export interface ChatMessage {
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

export function useChat() {
  const { t, i18n } = useTranslation()
  // 根据当前语言动态选择时间本地化区域
  const dateLocale = useMemo(() => {
    const lang = i18n.language || "en"
    if (lang.toLowerCase().startsWith("zh")) return "zh-CN"
    if (lang.toLowerCase().startsWith("en")) return "en-US"
    return lang
  }, [i18n.language])

  const queryClient = useQueryClient()
  const messageEndRef = useRef<HTMLDivElement>(null)
  const wsRef = useRef<WebSocket | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // 状态
  const [selectedRoom, setSelectedRoom] = useState<ChatRoom | null>(null)
  const selectedRoomRef = useRef<ChatRoom | null>(null)
  useEffect(() => {
    selectedRoomRef.current = selectedRoom
  }, [selectedRoom])

  const [messageInput, setMessageInput] = useState("")
  const [searchTerm, setSearchTerm] = useState("")
  const [localMessages, setLocalMessages] = useState<ChatMessage[]>([])
  const [createGroupOpen, setCreateGroupOpen] = useState(false)
  const [newGroupName, setNewGroupName] = useState("")
  const [connected, setConnected] = useState(false)
  const [groupSettingsOpen, setGroupSettingsOpen] = useState(false)

  // 表情包与快捷语常用状态
  const [quickReplies, setQuickReplies] = useState<string[]>(() => {
    if (typeof window !== "undefined") {
      const stored = window.localStorage.getItem("chat_quick_replies")
      if (stored) {
        try {
          return JSON.parse(stored)
        } catch {
          // 解析失败时使用默认
        }
      }
    }
    return [
      t("system.chat.defaultReplies.greeting"),
      t("system.chat.defaultReplies.acknowledged"),
      t("system.chat.defaultReplies.checking"),
      t("system.chat.defaultReplies.received"),
      t("system.chat.defaultReplies.thanks"),
      t("system.chat.defaultReplies.needToVerify"),
      t("system.chat.defaultReplies.noProblem"),
      t("system.chat.defaultReplies.sorryWait"),
      t("system.chat.defaultReplies.anythingElse"),
      t("system.chat.defaultReplies.goodLuck"),
    ]
  })
  const [quickReplyTextarea, setQuickReplyTextarea] = useState("")
  const [manageQuickReplyOpen, setManageQuickReplyOpen] = useState(false)
  const [previewUrl, setPreviewUrl] = useState("")
  const [previewOpen, setPreviewOpen] = useState(false)
  const [uploading, setUploading] = useState(false)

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

  const historyMessages: ChatMessage[] = useMemo(() => historyData?.items || [], [historyData?.items])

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

            const currentRoom = selectedRoomRef.current
            const myId = Number(window.localStorage.getItem("uid")) || 0
            let isCurrentRoomMsg = false

            if (currentRoom) {
              if (data.event === "private_msg" && currentRoom.type === "private") {
                const targetId = currentRoom.targetId
                isCurrentRoomMsg =
                  (msg.senderId === myId && msg.receiverId === targetId) ||
                  (msg.senderId === targetId && msg.receiverId === myId)
              } else if (data.event === "group_msg" && currentRoom.type === "group") {
                isCurrentRoomMsg = msg.groupId === currentRoom.targetId
              }

              if (isCurrentRoomMsg) {
                // 追加到本地消息列表进行实时无缝渲染
                setLocalMessages((prev) => {
                  if (prev.some((m) => m.id === msg.id)) return prev
                  return [...prev, msg]
                })

                // 静默刷新历史消息缓存，保持数据绝对一致
                queryClient.invalidateQueries({ queryKey: ["chat-history", currentRoom.id] })

                // 如果是对方发过来的当前聊天私聊消息，顺便进行已读标记和计数刷新
                if (data.event === "private_msg" && msg.senderId !== myId) {
                  sysChatApi.markAsRead(currentRoom.targetId).then(() => {
                    queryClient.invalidateQueries({ queryKey: ["chat-rooms"] })
                    queryClient.invalidateQueries({ queryKey: ["unread-notice-count"] })
                  }).catch(() => {})
                }
              }
            }

            // 无论是否属于当前聊天室，只要有新消息都要触发会话列表刷新
            queryClient.invalidateQueries({ queryKey: ["chat-rooms"] })
          } else if (data.event === "notice") {
            toast.info(data.data?.title || t("common.labels.notice"))
            queryClient.invalidateQueries({ queryKey: ["unread-notice-count"] })
          } else if (data.event === "unread") {
            queryClient.invalidateQueries({ queryKey: ["unread-notice-count"] })
            queryClient.invalidateQueries({ queryKey: ["chat-rooms"] })
          } else if (data.event === "error") {
            console.error("[useChat] WebSocket business error:", data.data)
            toast.error(String(data.data))
          }
        } catch (err) {
          console.error("[useChat] Failed to parse WebSocket message:", err)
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
      setConnected(false)
    }
  }, [queryClient]) // eslint-disable-line react-hooks/exhaustive-deps -- t is stable from useTranslation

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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Track selectedRoom?.id to reset on room switch
  }, [selectedRoom?.id, queryClient])

  // 自动滚动到底部
  useEffect(() => {
    messageEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [allMessages.length])

  // 插入表情到光标处
  const insertEmoji = useCallback((emoji: string) => {
    const input = inputRef.current
    if (input) {
      const start = input.selectionStart || 0
      const end = input.selectionEnd || 0
      const text = messageInput
      const nextText = text.substring(0, start) + emoji + text.substring(end)
      setMessageInput(nextText)
      setTimeout(() => {
        input.focus()
        input.setSelectionRange(start + emoji.length, start + emoji.length)
      }, 0)
    } else {
      setMessageInput((prev) => prev + emoji)
    }
  }, [messageInput])

  // 插入常用语
  const insertQuickReply = useCallback((reply: string) => {
    setMessageInput((prev) => {
      const text = prev ? prev + "\n" + reply : reply
      return text
    })
    setTimeout(() => {
      inputRef.current?.focus()
    }, 0)
  }, [])

  // 保存常用语
  const handleSaveQuickReplies = useCallback(() => {
    const lines = quickReplyTextarea
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.length > 0)

    if (lines.length === 0) {
      toast.error(t("system.chat.toast.quickRepliesEmpty"))
      return
    }
    setQuickReplies(lines)
    window.localStorage.setItem("chat_quick_replies", JSON.stringify(lines))
    setManageQuickReplyOpen(false)
    toast.success(t("system.chat.toast.quickRepliesSaved"))
  }, [quickReplyTextarea, t])

  // 重置常用语
  const handleResetQuickReplies = useCallback(() => {
    const defaultReplies = [
      t("system.chat.defaultReplies.greeting"),
      t("system.chat.defaultReplies.acknowledged"),
      t("system.chat.defaultReplies.checking"),
      t("system.chat.defaultReplies.received"),
      t("system.chat.defaultReplies.thanks"),
      t("system.chat.defaultReplies.needToVerify"),
      t("system.chat.defaultReplies.noProblem"),
      t("system.chat.defaultReplies.sorryWait"),
      t("system.chat.defaultReplies.anythingElse"),
      t("system.chat.defaultReplies.goodLuck"),
    ]
    setQuickReplies(defaultReplies)
    window.localStorage.setItem("chat_quick_replies", JSON.stringify(defaultReplies))
    setQuickReplyTextarea(defaultReplies.join("\n"))
    toast.success(t("system.chat.toast.quickRepliesReset"))
  }, [t])

  // 打开管理常用语弹窗
  const openManageQuickReplies = useCallback(() => {
    setQuickReplyTextarea(quickReplies.join("\n"))
    setManageQuickReplyOpen(true)
  }, [quickReplies])

  // 图片文件上传并发送
  const handleImageUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return
    const file = files[0]

    if (file.size > 10 * 1024 * 1024) {
      toast.error(t("system.chat.toast.imageTooLarge"))
      return
    }

    setUploading(true)
    try {
      const res = await sysFileApi.upload(file)
      if (res && res.url) {
        const ws = wsRef.current
        if (!ws || ws.readyState !== WebSocket.OPEN) {
          toast.error(t("system.chat.toast.connectionLost"))
          return
        }

        if (selectedRoom?.type === "private") {
          ws.send(
            JSON.stringify({
              event: "private_msg",
              data: JSON.stringify({
                receiverId: selectedRoom.targetId,
                content: res.url,
                msgType: 2,
              }),
            })
          )
        } else if (selectedRoom?.type === "group") {
          ws.send(
            JSON.stringify({
              event: "group_msg",
              data: JSON.stringify({
                groupId: selectedRoom.targetId,
                content: res.url,
                msgType: 2,
              }),
            })
          )
        }
        toast.success(t("system.chat.toast.imageSent"))
      } else {
        toast.error(t("system.chat.toast.imageUploadFailNoUrl"))
      }
    } catch (err: any) {
      toast.error(err?.message || t("system.chat.toast.imageUploadFail"))
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ""
    }
  }, [selectedRoom, t])

  // 发送消息
  const handleSendMessage = useCallback(() => {
    if (!messageInput.trim() || !selectedRoom) return

    const ws = wsRef.current
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      console.error("[useChat] Failed to send message: WebSocket connection is not OPEN", ws?.readyState)
      toast.error(t("system.chat.toast.wsDisconnected"))
      return
    }

    if (selectedRoom.type === "private") {
      const payload = {
        event: "private_msg",
        data: JSON.stringify({
          receiverId: selectedRoom.targetId,
          content: messageInput.trim(),
          msgType: 1,
        }),
      }
      ws.send(JSON.stringify(payload))
    } else {
      const payload = {
        event: "group_msg",
        data: JSON.stringify({
          groupId: selectedRoom.targetId,
          content: messageInput.trim(),
          msgType: 1,
        }),
      }
      ws.send(JSON.stringify(payload))
    }

    setMessageInput("")
  }, [messageInput, selectedRoom, t])

  // 拉黑/解除拉黑好友
  const handleBlockToggle = useCallback(async () => {
    if (!selectedRoom) return
    try {
      if (isBlocked) {
        await sysChatApi.unblock(selectedRoom.targetId)
        toast.success(t("system.chat.removedFromBlacklist"))
      } else {
        await sysChatApi.block(selectedRoom.targetId)
        toast.success(t("system.chat.blockedFriend"))
      }
      refetchBlocked()
    } catch {
      toast.error(t("system.chat.operationFailed"))
    }
  }, [selectedRoom, isBlocked, refetchBlocked, t])

  // 清空聊天记录
  const handleClearHistory = useCallback(async () => {
    if (!selectedRoom) return
    if (!window.confirm(t("system.chat.clearHistoryConfirm"))) return
    try {
      await sysChatApi.clearHistory(selectedRoom.targetId)
      toast.success(t("system.chat.clearedHistory"))
      setLocalMessages([])
      queryClient.invalidateQueries({ queryKey: ["chat-history", selectedRoom.id] })
    } catch {
      toast.error(t("system.chat.clearFailed"))
    }
  }, [selectedRoom, queryClient, t])

  // 创建群聊
  const createGroupMutation = useMutation({
    mutationFn: (data: { name: string; memberIds: number[] }) =>
      sysChatApi.createGroup(data),
    onSuccess: () => {
      toast.success(t("system.chat.toast.groupCreateSuccess"))
      setCreateGroupOpen(false)
      setNewGroupName("")
      queryClient.invalidateQueries({ queryKey: ["chat-rooms"] })
    },
    onError: () => toast.error(t("system.chat.toast.groupCreateFail")),
  })

  // 过滤会话列表
  const filteredRooms = useMemo(() => {
    if (!searchTerm) return rooms
    return rooms.filter((r) =>
      r.name.toLowerCase().includes(searchTerm.toLowerCase())
    )
  }, [rooms, searchTerm])

  // 格式化居中的时间线分割线
  const formatDividerTime = useCallback((timeStr: string) => {
    const date = new Date(timeStr)
    const now = new Date()
    const isToday = date.toDateString() === now.toDateString()
    
    const yesterday = new Date(now)
    yesterday.setDate(now.getDate() - 1)
    const isYesterday = date.toDateString() === yesterday.toDateString()
    
    const timePart = date.toLocaleTimeString(dateLocale, {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    })

    if (isToday) {
      return timePart
    }
    if (isYesterday) {
      return `${t("system.chat.yesterday")} ${timePart}`
    }
    const datePart = date.toLocaleDateString(dateLocale, {
      month: "2-digit",
      day: "2-digit",
    })
    return `${datePart} ${timePart}`
  }, [t, dateLocale])

  const [sidebarOpen, setSidebarOpen] = useState(true)

  return {
    t,
    queryClient,
    messageEndRef,
    fileInputRef,
    inputRef,
    selectedRoom,
    setSelectedRoom,
    messageInput,
    setMessageInput,
    searchTerm,
    setSearchTerm,
    localMessages,
    createGroupOpen,
    setCreateGroupOpen,
    newGroupName,
    setNewGroupName,
    connected,
    groupSettingsOpen,
    setGroupSettingsOpen,
    quickReplies,
    quickReplyTextarea,
    setQuickReplyTextarea,
    manageQuickReplyOpen,
    setManageQuickReplyOpen,
    previewUrl,
    setPreviewUrl,
    previewOpen,
    setPreviewOpen,
    uploading,
    currentUserId,
    rooms,
    roomsLoading,
    isBlocked,
    historyMessages,
    historyLoading,
    allMessages,
    insertEmoji,
    insertQuickReply,
    handleSaveQuickReplies,
    handleResetQuickReplies,
    openManageQuickReplies,
    handleImageUpload,
    handleSendMessage,
    handleBlockToggle,
    handleClearHistory,
    createGroupMutation,
    filteredRooms,
    formatDividerTime,
    sidebarOpen,
    setSidebarOpen,
  }
}
