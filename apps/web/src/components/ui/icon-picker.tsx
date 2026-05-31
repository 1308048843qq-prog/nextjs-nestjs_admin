"use client";

import { useMemo, useState } from "react";
import * as LucideIcons from "lucide-react";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useTranslation } from "react-i18next";
import { ICON_CATEGORIES, ICON_CATEGORY_NAMES } from "./icon-picker-data";

type IconComponent = React.FC<React.SVGProps<SVGSVGElement>>;
const IconMap = LucideIcons as unknown as Record<string, IconComponent>;

// 排除非图标导出和重复的别名变体，用于全量搜索
const EXCLUDED = new Set([
  "default",
  "icons",
  "createLucideIcon",
  "defaultAttributes",
  "toKebabCase",
]);

const allIconNames = Object.entries(LucideIcons)
  .filter(
    ([name, val]) =>
      !EXCLUDED.has(name) &&
      !name.endsWith("Icon") &&
      !name.startsWith("Lucide") &&
      typeof val === "object" &&
      val !== null &&
      "$$typeof" in val,
  )
  .map(([name]) => name);

interface IconPickerProps {
  value?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
}

export function IconPicker({
  value,
  onChange,
  placeholder,
  className,
  disabled,
}: IconPickerProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState(ICON_CATEGORY_NAMES[0]);
  const finalPlaceholder = placeholder || t("system.icon.placeholder");

  // 有搜索词时检索全部图标；否则展示当前分类
  const displayedIcons = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (q) {
      return allIconNames
        .filter((name) => name.toLowerCase().includes(q))
        .slice(0, 120);
    }
    return ICON_CATEGORIES[activeCategory] ?? [];
  }, [search, activeCategory]);

  const SelectedIcon = value ? IconMap[value] : null;

  const handleSelect = (name: string) => {
    onChange?.(name);
    setOpen(false);
    setSearch("");
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        className={cn(
          "flex w-full items-center gap-2 rounded-lg border bg-clip-padding px-3 py-2 text-left text-sm font-normal outline-none",
          "border-input bg-background hover:bg-accent hover:text-accent-foreground",
          "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          "disabled:cursor-not-allowed disabled:opacity-50",
          !value && "text-muted-foreground",
          className,
        )}
        disabled={disabled}
      >
        {SelectedIcon ? (
          <>
            <SelectedIcon className="size-4 shrink-0" />
            <span>{value}</span>
          </>
        ) : (
          <span>{finalPlaceholder}</span>
        )}
      </PopoverTrigger>
      <PopoverContent className="w-[480px] p-0" align="start">
        <div className="border-b p-2">
          <Input
            placeholder={t("system.icon.searchPlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-8"
          />
        </div>
        <div className="flex h-[300px]">
          {/* 左侧分类栏：搜索时隐藏 */}
          {!search.trim() && (
            <div className="w-24 shrink-0 overflow-y-auto border-r py-1">
              {ICON_CATEGORY_NAMES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={cn(
                    "block w-full px-2 py-1.5 text-left text-xs transition-colors hover:bg-accent hover:text-accent-foreground",
                    activeCategory === cat
                      ? "bg-accent font-medium text-accent-foreground"
                      : "text-muted-foreground",
                  )}
                  onClick={() => setActiveCategory(cat)}
                >
                  {t(`system.icon.group.${cat}`) || cat}
                </button>
              ))}
            </div>
          )}

          {/* 右侧图标网格 */}
          <div className="flex-1 overflow-y-auto p-2">
            <div className="grid grid-cols-7 gap-1">
              {displayedIcons.map((name) => {
                const Icon = IconMap[name];
                if (!Icon) return null;
                return (
                  <button
                    key={name}
                    type="button"
                    className={cn(
                      "flex size-9 items-center justify-center rounded-md hover:bg-accent hover:text-accent-foreground",
                      value === name &&
                        "bg-primary text-primary-foreground hover:bg-primary/90",
                    )}
                    title={name}
                    onClick={() => handleSelect(name)}
                  >
                    <Icon className="size-[18px]" />
                  </button>
                );
              })}
            </div>
            {displayedIcons.length === 0 && (
              <div className="py-10 text-center text-sm text-muted-foreground">
                {t("system.icon.noMatch")}
              </div>
            )}
            {search.trim() && displayedIcons.length >= 120 && (
              <div className="pt-2 text-center text-xs text-muted-foreground">
                {t("system.icon.limitNotice")}
              </div>
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
