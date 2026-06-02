"use client"

import { useMemo } from "react"
import { useTranslation } from "react-i18next"
import { Loader2, Hash, Settings, UserCheck, UserMinus, Trash2, MessageSquare, ChevronLeft, PanelLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"
import type { ChatRoom, ChatMessage } from "../hooks/use-chat"

interface ChatMessagesProps {
  t: any
  selectedRoom: ChatRoom | null
  historyLoading: boolean
  allMessages: ChatMessage[]
  currentUserId: number
  isBlocked: boolean
  handleBlockToggle: () => void
  handleClearHistory: () => void
  setGroupSettingsOpen: (open: boolean) => void
  formatDividerTime: (timeStr: string) => string
  setPreviewUrl: (url: string) => void
  setPreviewOpen: (open: boolean) => void
  messageEndRef: { current: HTMLDivElement | null }
  sidebarOpen: boolean
  setSidebarOpen: (open: boolean) => void
  setSelectedRoom: (room: ChatRoom | null) => void
}

export function ChatMessages({
  t,
  selectedRoom,
  historyLoading,
  allMessages,
  currentUserId,
  isBlocked,
  handleBlockToggle,
  handleClearHistory,
  setGroupSettingsOpen,
  formatDividerTime,
  setPreviewUrl,
  setPreviewOpen,
  messageEndRef,
  sidebarOpen,
  setSidebarOpen,
  setSelectedRoom,
}: ChatMessagesProps) {
  const { i18n } = useTranslation()
  // 根据当前语言动态选择时间本地化区域
  const dateLocale = useMemo(() => {
    const lang = i18n.language || "en"
    if (lang.toLowerCase().startsWith("zh")) return "zh-CN"
    if (lang.toLowerCase().startsWith("en")) return "en-US"
    return lang
  }, [i18n.language])

  // 获取头像初始字母
  const getInitial = (name: string) =>
    name ? name.charAt(0).toUpperCase() : "?"

  if (!selectedRoom) {
    return (
      <div className="flex-1 flex items-center justify-center text-muted-foreground min-h-0 bg-muted/10 hidden md:flex">
        <div className="text-center space-y-3">
          <MessageSquare className="h-16 w-16 mx-auto opacity-20" />
          <p className="text-lg font-medium">{t("system.chat.emptyState.title")}</p>
          <p className="text-sm">{t("system.chat.emptyState.desc")}</p>
        </div>
      </div>
    )
  }

  return (
    <div className={cn(
      "flex-1 flex flex-col min-h-0 bg-muted/5 relative",
      selectedRoom ? "flex" : "hidden md:flex"
    )}>
      {/* 聊天头 */}
      <div className="h-14 border-b flex items-center px-4 gap-3 shrink-0 bg-card z-10">
        {/* 1. 移动端返回会话列表按钮：只在 md 以下分辨率且有选中房间时显示 */}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setSelectedRoom(null)}
          className="md:hidden h-8 w-8 text-muted-foreground hover:text-foreground shrink-0 mr-1"
          title={t("system.chat.backToList")}
        >
          <ChevronLeft className="h-5 w-5" />
        </Button>

        {/* 2. PC端侧边栏收展折叠按钮：只在 md 以上显示，提供极其流畅的大屏体验 */}
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="hidden md:flex h-8 w-8 text-muted-foreground hover:text-foreground shrink-0 mr-1"
          title={sidebarOpen ? t("system.chat.collapseSidebar") : t("system.chat.expandSidebar")}
        >
          <PanelLeft className={cn("h-4 w-4 transition-transform duration-300", !sidebarOpen && "rotate-180")} />
        </Button>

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
            {selectedRoom.type === "private" ? t("system.chat.private") : t("system.chat.group")}
          </p>
        </div>

        {selectedRoom.type === "group" ? (
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setGroupSettingsOpen(true)}
            className="ml-auto"
            title={t("system.chat.groupSettings")}
          >
            <Settings className="h-4 w-4" />
          </Button>
        ) : (
          <div className="ml-auto flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={handleBlockToggle}
              title={isBlocked ? t("system.chat.removeFromBlacklist") : t("system.chat.blockFriend")}
              className={cn(isBlocked && "text-destructive hover:bg-destructive/10")}
            >
              {isBlocked ? <UserCheck className="h-4 w-4" /> : <UserMinus className="h-4 w-4" />}
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleClearHistory}
              title={t("system.chat.clearHistory")}
              className="text-destructive hover:bg-destructive/10"
            >
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>

      {/* 消息展示滚动区 - min-h-0 是实现内部绝对滚动的灵丹妙药 */}
      <ScrollArea className="flex-1 p-4 min-h-0">
        {historyLoading ? (
          <div className="flex items-center justify-center h-32 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin mr-2" />
            {t("system.chat.loadingMessages")}
          </div>
        ) : allMessages.length === 0 ? (
          <div className="flex items-center justify-center h-32 text-muted-foreground text-sm">
            {t("system.chat.noMessages")}
          </div>
        ) : (
          <div className="space-y-4">
            {allMessages.map((msg, idx) => {
              const isSelf = msg.senderId === currentUserId
              const prevMsg = idx > 0 ? allMessages[idx - 1] : undefined

              // 计算是否显示居中时间线 (与上一条相差5分钟以上)
              let showTimeDivider = false
              if (!prevMsg) {
                showTimeDivider = true
              } else {
                const diff = new Date(msg.sendTime).getTime() - new Date(prevMsg.sendTime).getTime()
                showTimeDivider = diff > 5 * 60 * 1000
              }

              // 群聊中非自己的消息才在顶部显示名字
              const showSenderName = !isSelf && selectedRoom?.type === "group"

              return (
                <div key={msg.id} className="space-y-2">
                  {showTimeDivider && (
                    <div className="flex justify-center my-3.5">
                      <span className="text-[10px] bg-muted/60 px-2.5 py-0.5 rounded text-muted-foreground/70 font-medium tracking-wide">
                        {formatDividerTime(msg.sendTime)}
                      </span>
                    </div>
                  )}

                  <div
                    className={cn(
                      "flex gap-3",
                      isSelf && "flex-row-reverse"
                    )}
                  >
                    <Avatar className="h-8 w-8 shrink-0 shadow-xs border">
                      {msg.senderAvatar && (
                        <AvatarImage src={msg.senderAvatar} />
                      )}
                      <AvatarFallback className="text-xs bg-primary/10 text-primary">
                        {getInitial(msg.senderName || "")}
                      </AvatarFallback>
                    </Avatar>

                    <div
                      className={cn(
                        "max-w-[70%] flex flex-col",
                        isSelf ? "items-end" : "items-start"
                      )}
                    >
                      {showSenderName && (
                        <span className="text-xs text-muted-foreground/80 font-medium mb-1 ml-1 truncate max-w-[150px]">
                          {msg.senderName}
                        </span>
                      )}

                      <div
                        className={cn(
                          msg.msgType === 2
                            ? "rounded-lg overflow-hidden border bg-background"
                            : "rounded-2xl px-3.5 py-2 text-sm leading-relaxed shadow-xs",
                          isSelf
                            ? msg.msgType === 2 ? "" : "bg-primary text-primary-foreground rounded-tr-sm"
                            : msg.msgType === 2 ? "" : "bg-muted rounded-tl-sm"
                        )}
                      >
                        {msg.msgType === 2 ? (
                          <img
                            src={msg.content}
                            alt={t("system.chat.imageAlt")}
                            className="max-w-[240px] max-h-[200px] object-cover cursor-pointer hover:opacity-95 transition-opacity"
                            onClick={() => {
                              setPreviewUrl(msg.content)
                              setPreviewOpen(true)
                            }}
                          />
                        ) : (
                          msg.content
                        )}
                      </div>

                      {/* 气泡下方的微弱分钟时间 */}
                      <span className="text-[9px] text-muted-foreground/40 mt-1 px-1 select-none">
                        {new Date(msg.sendTime).toLocaleTimeString(dateLocale, {
                          hour: "2-digit",
                          minute: "2-digit",
                          hour12: false
                        })}
                      </span>
                    </div>
                  </div>
                </div>
              )
            })}
            <div ref={messageEndRef} />
          </div>
        )}
      </ScrollArea>
    </div>
  )
}
