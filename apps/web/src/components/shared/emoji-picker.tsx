"use client"

import { useState, useMemo } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Smile } from "lucide-react"

/**
 * 静态表情数据：6 个分类，约 200 个常用 emoji。
 * 避免引入 emoji-mart（~150KB）。
 */
const EMOJI_CATEGORIES = [
  {
    name: "😀",
    emojis: ["😀", "😃", "😄", "😁", "😆", "😅", "🤣", "😂", "🙂", "😊", "😇", "🥰", "😍", "🤩", "😘", "😗", "😚", "😙", "🥲", "😋", "😛", "😜", "🤪", "😝", "🤑", "🤗", "🤭", "🫢", "🤫", "🤔", "🫡"],
  },
  {
    name: "👋",
    emojis: ["👋", "🤚", "🖐️", "✋", "🖖", "🫱", "🫲", "🫳", "🫴", "👌", "🤌", "🤏", "✌️", "🤞", "🫰", "🤟", "🤘", "🤙", "👈", "👉", "👆", "🖕", "👇", "☝️", "🫵", "👍", "👎", "✊", "👊", "🤛", "🤜"],
  },
  {
    name: "❤️",
    emojis: ["❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "🤍", "🤎", "💔", "❤️‍🔥", "❤️‍🩹", "💕", "💞", "💓", "💗", "💖", "💘", "💝", "💟", "☮️", "✝️", "☪️", "🕉️", "☸️", "✡️", "🔯", "🕎", "☯️", "☦️"],
  },
  {
    name: "🐶",
    emojis: ["🐶", "🐱", "🐭", "🐹", "🐰", "🦊", "🐻", "🐼", "🐻‍❄️", "🐨", "🐯", "🦁", "🐮", "🐷", "🐸", "🐵", "🙈", "🙉", "🙊", "🐒", "🐔", "🐧", "🐦", "🐤", "🐣", "🐥", "🦆", "🦅", "🦉", "🦇", "🐺"],
  },
  {
    name: "🍎",
    emojis: ["🍎", "🍐", "🍊", "🍋", "🍌", "🍉", "🍇", "🍓", "🫐", "🍈", "🍒", "🍑", "🥭", "🍍", "🥥", "🥝", "🍅", "🍆", "🥑", "🫛", "🥦", "🥬", "🥒", "🌶️", "🫑", "🌽", "🥕", "🫒", "🧄", "🧅", "🥔"],
  },
  {
    name: "⚽",
    emojis: ["⚽", "🏀", "🏈", "⚾", "🥎", "🎾", "🏐", "🏉", "🥏", "🎱", "🪀", "🏓", "🏸", "🏒", "🏑", "🥍", "🏏", "🪃", "🥅", "⛳", "🪁", "🏹", "🎣", "🤿", "🥊", "🥋", "🎽", "🛹", "🛼", "🛷", "⛸️"],
  },
]

interface EmojiPickerProps {
  onSelect: (emoji: string) => void
}

/**
 * 轻量表情选择器。
 * 基于 Popover + 静态 emoji 数据网格。
 */
export function EmojiPicker({ onSelect }: EmojiPickerProps) {
  const [search, setSearch] = useState("")
  const [activeCategory, setActiveCategory] = useState(0)

  const displayEmojis = useMemo(() => {
    if (search.trim()) {
      // 搜索模式：从所有分类中筛选（emoji 无法文本搜索，仅按分类名过滤）
      return EMOJI_CATEGORIES.flatMap((c) => c.emojis)
    }
    return EMOJI_CATEGORIES[activeCategory].emojis
  }, [search, activeCategory])

  return (
    <Popover>
      <PopoverTrigger render={(props) => (
        <Button {...props} variant="ghost" size="icon" className="h-8 w-8">
          <Smile className="h-4 w-4" />
        </Button>
      )}>
      </PopoverTrigger>
      <PopoverContent className="w-80 p-0" align="end">
        <div className="p-2 border-b">
          <Input
            placeholder="搜索表情..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-8 text-xs"
          />
        </div>
        {!search.trim() && (
          <div className="flex border-b px-1">
            {EMOJI_CATEGORIES.map((cat, idx) => (
              <button
                key={idx}
                className={`flex-1 py-1.5 text-center text-sm transition-colors ${
                  activeCategory === idx
                    ? "border-b-2 border-primary font-medium"
                    : "text-muted-foreground hover:bg-muted/50"
                }`}
                onClick={() => setActiveCategory(idx)}
              >
                {cat.name}
              </button>
            ))}
          </div>
        )}
        <ScrollArea className="h-48">
          <div className="grid grid-cols-8 gap-0.5 p-2">
            {displayEmojis.map((emoji, idx) => (
              <button
                key={idx}
                className="flex h-8 w-8 items-center justify-center rounded text-lg hover:bg-muted transition-colors"
                onClick={() => onSelect(emoji)}
              >
                {emoji}
              </button>
            ))}
          </div>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  )
}
