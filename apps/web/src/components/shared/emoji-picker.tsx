"use client"

import { useMemo } from "react"
import dynamic from "next/dynamic"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Smile } from "lucide-react"
import { useTheme } from "@/context/theme-provider"
import { Theme, Categories } from "emoji-picker-react"

// 动态导入表情包选择器，避免 SSR 报错并提升性能
const Picker = dynamic(
  () => import("emoji-picker-react").then((mod) => mod.default),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[320px] w-[320px] items-center justify-center text-xs text-muted-foreground">
        Loading...
      </div>
    ),
  }
)

interface EmojiPickerProps {
  onSelect: (emoji: string) => void
}

/**
 * 社区人气最高、功能最强大的 Emoji 表情选择器 (基于 emoji-picker-react 封装)
 * 支持与系统全局主题 (Dark / Light) 以及全局配色 Preset 100% 自动同步，无缝贴合
 */
export function EmojiPicker({ onSelect }: EmojiPickerProps) {
  const { t } = useTranslation()
  const { resolvedTheme } = useTheme()

  // 判定当前需要传给 emoji-picker 的主题，确保 100% 随系统全局切换
  const pickerTheme = useMemo(() => {
    return resolvedTheme === "dark" ? Theme.DARK : Theme.LIGHT
  }, [resolvedTheme])

  // 配置表情包分类的多语言 i18n 点路径 Key，消除任何硬编码，确保一键汉化强一致
  const categoriesConfig = useMemo(() => [
    {
      category: Categories.SUGGESTED,
      name: t("system.chat.categories.suggested"),
    },
    {
      category: Categories.SMILEYS_PEOPLE,
      name: t("system.chat.categories.smileys_people"),
    },
    {
      category: Categories.ANIMALS_NATURE,
      name: t("system.chat.categories.animals_nature"),
    },
    {
      category: Categories.FOOD_DRINK,
      name: t("system.chat.categories.food_drink"),
    },
    {
      category: Categories.TRAVEL_PLACES,
      name: t("system.chat.categories.travel_places"),
    },
    {
      category: Categories.ACTIVITIES,
      name: t("system.chat.categories.activities"),
    },
    {
      category: Categories.OBJECTS,
      name: t("system.chat.categories.objects"),
    },
    {
      category: Categories.SYMBOLS,
      name: t("system.chat.categories.symbols"),
    },
    {
      category: Categories.FLAGS,
      name: t("system.chat.categories.flags"),
    },
  ], [t])

  return (
    <Popover>
      <PopoverTrigger render={(props) => (
        <Button
          {...props}
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-muted-foreground hover:text-foreground"
          title={t("system.chat.emoji")}
        >
          <Smile className="h-4 w-4" />
        </Button>
      )} />
      <PopoverContent className="w-auto p-0 border-none shadow-none origin-bottom-left" align="start">
        <div className="overflow-hidden rounded-lg border bg-popover shadow-md">
          {/* 通过局部 CSS 变量重写，完美打通 emoji-picker-react 与系统全局色彩 presets 和 Dark 模式 */}
          <style>{`
            .EmojiPickerReact {
              --epr-bg-color: var(--popover) !important;
              --epr-text-color: var(--foreground) !important;
              --epr-hover-bg-color: var(--accent) !important;
              --epr-focus-bg-color: var(--accent) !important;
              --epr-border-color: transparent !important;
              --epr-category-navigation-button-active-color: var(--primary) !important;
              --epr-search-input-bg-color: var(--background) !important;
              --epr-search-input-bg-color-active: var(--background) !important;
              --epr-search-input-text-color: var(--foreground) !important;
              --epr-search-input-placeholder-color: var(--muted-foreground) !important;
              --epr-search-input-border-color: var(--border) !important;
              --epr-search-input-border-color-active: var(--primary) !important;
              --epr-search-input-icon-color: var(--muted-foreground) !important;
              --epr-category-label-bg-color: var(--popover) !important;
              --epr-category-label-text-color: var(--foreground) !important;
              --epr-highlight-color: var(--primary) !important;
            }
          `}</style>
          <Picker
            onEmojiClick={(emojiData) => onSelect(emojiData.emoji)}
            autoFocusSearch={false}
            lazyLoadEmojis={true}
            previewConfig={{ showPreview: false }}
            skinTonesDisabled={true}
            searchPlaceholder={t("system.chat.search_emoji_placeholder")}
            height={320}
            width={320}
            theme={pickerTheme}
            categories={categoriesConfig}
          />
        </div>
      </PopoverContent>
    </Popover>
  )
}
