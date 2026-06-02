"use client"

import { useTranslation } from "react-i18next"
import { useCurrentPageMeta } from "@/hooks/use-current-page-meta"
import { SectionPageLayout } from "@/components/layout/components/section-page-layout"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

// 引入解耦后的自定义 Hook 和子组件
import { useChat } from "./hooks/use-chat"
import { ChatSidebar } from "./components/chat-sidebar"
import { ChatMessages } from "./components/chat-messages"
import { ChatInputArea } from "./components/chat-input-area"
import { GroupSettingsDialog } from "./components/group-settings-dialog"

export default function ChatPage() {
  const { icon: PageIcon } = useCurrentPageMeta()
  const { t } = useTranslation()

  // 一键获取所有高度解耦的聊天状态和核心逻辑
  const {
    messageEndRef,
    fileInputRef,
    inputRef,
    selectedRoom,
    setSelectedRoom,
    messageInput,
    setMessageInput,
    searchTerm,
    setSearchTerm,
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
    roomsLoading,
    isBlocked,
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
    queryClient,
    sidebarOpen,
    setSidebarOpen,
  } = useChat()

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title icon={PageIcon}>
        {t("system.chat.title")}
        <Badge
          variant={connected ? "default" : "secondary"}
          className={cn(
            "ml-2 text-xs",
            connected
              ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
              : ""
          )}
        >
          {connected ? t("system.chat.connected") : t("system.chat.disconnected")}
        </Badge>
      </SectionPageLayout.Title>
      <SectionPageLayout.Actions>
        <Button size="sm" onClick={() => setCreateGroupOpen(true)}>
          {t("system.chat.createGroup")}
        </Button>
      </SectionPageLayout.Actions>
      <SectionPageLayout.Content>
        {/* 
          1. h-[calc(100vh-13rem)]：撤回高度与负 margin 样式微调，恢复到最稳妥无争议的初始安全高度。
          2. min-h-0：杜绝一切 Flex 容器计算偏离导致的滚动撑破坍塌 Bug
        */}
        <div className="flex h-[calc(100vh-13rem)] rounded-lg border bg-card overflow-hidden min-h-0 shadow-sm">
          {/* 左侧：会话列表 (组件层分层解耦) */}
          <ChatSidebar
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            roomsLoading={roomsLoading}
            filteredRooms={filteredRooms}
            selectedRoom={selectedRoom}
            setSelectedRoom={setSelectedRoom}
            sidebarOpen={sidebarOpen}
          />

          {/* 右侧：聊天主视口 (组件层分层解耦，在 md 以下分辨率且没有选中会话时完全隐藏，把空间留给侧边栏满屏展现) */}
          <div className={cn(
            "flex-1 flex flex-col min-h-0",
            selectedRoom ? "flex" : "hidden md:flex"
          )}>
            {/* 消息滚动及气泡渲染区 */}
            <ChatMessages
              t={t}
              selectedRoom={selectedRoom}
              historyLoading={historyLoading}
              allMessages={allMessages}
              currentUserId={currentUserId}
              isBlocked={isBlocked}
              handleBlockToggle={handleBlockToggle}
              handleClearHistory={handleClearHistory}
              setGroupSettingsOpen={setGroupSettingsOpen}
              formatDividerTime={formatDividerTime}
              setPreviewUrl={setPreviewUrl}
              setPreviewOpen={setPreviewOpen}
              messageEndRef={messageEndRef}
              sidebarOpen={sidebarOpen}
              setSidebarOpen={setSidebarOpen}
              setSelectedRoom={setSelectedRoom}
            />

            {/* 仅在选中房间时才渲染底部输入工具栏，且工具栏 shrink-0 强力锁死高度防止坍塌 */}
            {selectedRoom && (
              <ChatInputArea
                t={t}
                messageInput={messageInput}
                setMessageInput={setMessageInput}
                connected={connected}
                uploading={uploading}
                quickReplies={quickReplies}
                fileInputRef={fileInputRef}
                inputRef={inputRef}
                handleImageUpload={handleImageUpload}
                handleSendMessage={handleSendMessage}
                insertEmoji={insertEmoji}
                insertQuickReply={insertQuickReply}
                openManageQuickReplies={openManageQuickReplies}
              />
            )}
          </div>
        </div>

        {/* 顶层弹窗与 Dialog 保持在此处挂载，避免组件嵌套干扰 */}
        {/* 创建群聊弹窗 */}
        <Dialog open={createGroupOpen} onOpenChange={setCreateGroupOpen}>
          <DialogContent className="sm:max-w-[400px]">
            <DialogHeader>
              <DialogTitle>{t("system.chat.createGroup")}</DialogTitle>
              <DialogDescription>
                {t("system.chat.createGroupDesc")}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <Input
                placeholder={t("system.chat.groupNamePlaceholder")}
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
              />
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => setCreateGroupOpen(false)}
              >
                {t("common.cancel")}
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
                {createGroupMutation.isPending ? t("system.chat.creating") : t("common.actions.create")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* 群聊信息配置弹窗 */}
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

        {/* 管理快捷语弹窗 */}
        <Dialog open={manageQuickReplyOpen} onOpenChange={setManageQuickReplyOpen}>
          <DialogContent className="sm:max-w-[460px]">
            <DialogHeader>
              <DialogTitle>{t("system.chat.manageQuickReply")}</DialogTitle>
              <DialogDescription>
                {t("system.chat.quickReplyTip")}
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <textarea
                className="w-full h-48 p-3 rounded-md border bg-transparent text-sm focus:outline-none focus:ring-1 focus:ring-primary resize-none"
                placeholder={t("system.chat.inputQuickReplyPlaceholder")}
                value={quickReplyTextarea}
                onChange={(e) => setQuickReplyTextarea(e.target.value)}
              />
            </div>
            <DialogFooter className="flex justify-between items-center w-full">
              <Button
                variant="secondary"
                onClick={handleResetQuickReplies}
                className="mr-auto"
              >
                {t("system.chat.actions.reset")}
              </Button>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setManageQuickReplyOpen(false)}
                >
                  {t("system.chat.actions.cancel")}
                </Button>
                <Button onClick={handleSaveQuickReplies}>
                  {t("system.chat.actions.save")}
                </Button>
              </div>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* 图片大图预览弹窗 */}
        <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
          <DialogContent className="max-w-[90vw] md:max-w-[60vw] p-1 overflow-hidden border-none bg-transparent shadow-none flex items-center justify-center">
            <img
              src={previewUrl}
              alt="Preview"
              className="max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl border"
            />
          </DialogContent>
        </Dialog>
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
