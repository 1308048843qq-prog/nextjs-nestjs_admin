"use client"

import React from "react"
import { Loader2, Image, Zap, Send } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { ScrollArea } from "@/components/ui/scroll-area"
import { EmojiPicker } from "@/components/shared/emoji-picker"

interface ChatInputAreaProps {
  t: any
  messageInput: string
  setMessageInput: (val: string) => void
  connected: boolean
  uploading: boolean
  quickReplies: string[]
  fileInputRef: React.RefObject<HTMLInputElement | null>
  inputRef: React.RefObject<HTMLInputElement | null>
  handleImageUpload: (e: React.ChangeEvent<HTMLInputElement>) => void
  handleSendMessage: () => void
  insertEmoji: (emoji: string) => void
  insertQuickReply: (reply: string) => void
  openManageQuickReplies: () => void
}

export function ChatInputArea({
  t,
  messageInput,
  setMessageInput,
  connected,
  uploading,
  quickReplies,
  fileInputRef,
  inputRef,
  handleImageUpload,
  handleSendMessage,
  insertEmoji,
  insertQuickReply,
  openManageQuickReplies,
}: ChatInputAreaProps) {
  return (
    <div className="border-t p-3 shrink-0 space-y-2 bg-card">
      {/* 输入工具栏 */}
      <div className="flex items-center gap-1.5 px-1">
        {/* 表情包 */}
        <EmojiPicker onSelect={insertEmoji} />
        
        {/* 图片上传 */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={handleImageUpload}
          accept="image/*"
          className="hidden"
        />
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-muted-foreground hover:text-foreground"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          title={t("system.chat.send_image")}
        >
          {uploading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Image className="h-4 w-4" />
          )}
        </Button>

        {/* 快捷常用语 */}
        <Popover>
          <PopoverTrigger render={(props) => (
            <Button
              {...props}
              variant="ghost"
              size="icon"
              className="h-8 w-8 text-muted-foreground hover:text-foreground"
              title={t("system.chat.quick_reply")}
            >
              <Zap className="h-4 w-4" />
            </Button>
          )} />
          <PopoverContent className="w-80 p-0" align="start">
            <div className="flex items-center justify-between p-2.5 border-b">
              <span className="text-xs font-semibold">{t("system.chat.quick_reply")}</span>
              <Button
                variant="link"
                size="sm"
                className="h-auto p-0 text-xs"
                onClick={openManageQuickReplies}
              >
                {t("system.chat.manage")}
              </Button>
            </div>
            <ScrollArea className="h-48">
              <div className="p-1 space-y-0.5">
                {quickReplies.map((reply, idx) => (
                  <button
                    key={idx}
                    className="w-full text-left px-2.5 py-1.5 text-xs rounded hover:bg-muted transition-colors truncate"
                    onClick={() => insertQuickReply(reply)}
                    title={reply}
                  >
                    {reply}
                  </button>
                ))}
              </div>
            </ScrollArea>
          </PopoverContent>
        </Popover>
      </div>

      {/* 文字输入区域 */}
      <div className="flex items-center gap-2">
        <Input
          ref={inputRef}
          value={messageInput}
          onChange={(e) => setMessageInput(e.target.value)}
          placeholder={t("system.chat.input_placeholder")}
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
  )
}
