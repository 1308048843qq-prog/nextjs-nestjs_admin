"use client"

import React from "react"
import { useTranslation } from "react-i18next"
import { Search, Loader2, Users, Hash } from "lucide-react"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { ChatRoom } from "../hooks/use-chat"

interface ChatSidebarProps {
  searchTerm: string
  setSearchTerm: (val: string) => void
  roomsLoading: boolean
  filteredRooms: ChatRoom[]
  selectedRoom: ChatRoom | null
  setSelectedRoom: (room: ChatRoom) => void
  sidebarOpen: boolean
}

export function ChatSidebar({
  searchTerm,
  setSearchTerm,
  roomsLoading,
  filteredRooms,
  selectedRoom,
  setSelectedRoom,
  sidebarOpen,
}: ChatSidebarProps) {
  const { t } = useTranslation()

  // 获取头像初始字母
  const getInitial = (name: string) =>
    name ? name.charAt(0).toUpperCase() : "?"

  return (
    <div
      className={cn(
        "shrink-0 border-r flex flex-col min-h-0 transition-all duration-300 ease-in-out bg-card",
        sidebarOpen ? "w-72" : "w-0 overflow-hidden border-r-0",
        selectedRoom ? "hidden md:flex" : "w-full md:w-72"
      )}
    >
      {/* 搜索 */}
      <div className="p-3 border-b shrink-0">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={t("system.chat.searchPlaceholder")}
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 h-9"
          />
        </div>
      </div>

      {/* 会话列表 */}
      <ScrollArea className="flex-1 min-h-0">
        {roomsLoading ? (
          <div className="flex items-center justify-center h-32 text-muted-foreground">
            <Loader2 className="h-5 w-5 animate-spin mr-2" />
            {t("common.loading")}
          </div>
        ) : filteredRooms.length === 0 ? (
          <div className="flex items-center justify-center h-32 text-muted-foreground text-sm">
            {t("system.chat.noRooms")}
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
                    {room.type === "private" ? t("system.chat.private") : t("system.chat.group")}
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
  )
}
