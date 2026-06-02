"use client"

import { useState, useMemo, useCallback } from "react"
import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { ChevronDown, ChevronRight, Check } from "lucide-react"
import { cn } from "@/lib/utils"

export interface TreeNode {
  id: number | string
  label: string
  children?: TreeNode[]
  [key: string]: unknown
}

interface TreeSelectProps {
  /** 树形数据 */
  data: TreeNode[]
  /** 当前选中值（单选为 id，多选为 id 数组） */
  value?: number | string | (number | string)[]
  /** 选中回调 */
  onChange?: (value: number | string | (number | string)[] | undefined) => void
  /** 是否多选 */
  multiple?: boolean
  /** 占位文本 */
  placeholder?: string
  /** 是否禁用 */
  disabled?: boolean
  /** 自定义类名 */
  className?: string
}

/**
 * 树形选择组件。
 * 基于 Popover + 递归 Checkbox 实现。
 * 复用: 部门选择、菜单权限树、角色部门权限树。
 */
export function TreeSelect({
  data,
  value,
  onChange,
  multiple = false,
  placeholder,
  disabled = false,
  className,
}: TreeSelectProps) {
  const { t } = useTranslation()
  const fallbackPlaceholder = placeholder ?? t("common.select")
  const [open, setOpen] = useState(false)
  const [expanded, setExpanded] = useState<Set<number | string>>(new Set())

  const selectedSet = useMemo(() => {
    if (Array.isArray(value)) return new Set(value)
    if (value !== undefined && value !== null) return new Set([value])
    return new Set<number | string>()
  }, [value])

  // 收集所有叶子节点 id
  const getAllIds = useCallback((nodes: TreeNode[]): (number | string)[] => {
    return nodes.flatMap((n) => [n.id, ...getAllIds(n.children || [])])
  }, [])

  // 查找 label
  const findLabel = useCallback(
    (nodes: TreeNode[], id: number | string): string | undefined => {
      for (const n of nodes) {
        if (n.id === id) return n.label
        const found = findLabel(n.children || [], id)
        if (found) return found
      }
      return undefined
    },
    []
  )

  const toggleExpand = (id: number | string) => {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const handleCheck = (id: number | string) => {
    if (!multiple) {
      onChange?.(id)
      setOpen(false)
      return
    }
    const current = Array.isArray(value) ? [...value] : []
    const idx = current.indexOf(id)
    if (idx >= 0) current.splice(idx, 1)
    else current.push(id)
    onChange?.(current)
  }

  // 显示文本
  const displayText = useMemo(() => {
    if (Array.isArray(value)) {
      if (value.length === 0) return fallbackPlaceholder
      if (value.length === 1) return findLabel(data, value[0]) || fallbackPlaceholder
      return t("common.selectedCount", { count: value.length })
    }
    if (value !== undefined && value !== null) {
      return findLabel(data, value) || fallbackPlaceholder
    }
    return fallbackPlaceholder
  }, [value, data, fallbackPlaceholder, findLabel, t])

  const renderNode = (node: TreeNode, depth: number) => {
    const hasChildren = node.children && node.children.length > 0
    const isExpanded = expanded.has(node.id)

    return (
      <div key={node.id}>
        <div
          className={cn(
            "flex items-center gap-1 rounded-sm px-1 py-1 hover:bg-muted/50 transition-colors",
            selectedSet.has(node.id) && "bg-primary/5"
          )}
          style={{ paddingLeft: `${depth * 16 + 4}px` }}
        >
          {hasChildren ? (
            <button
              className="flex h-4 w-4 shrink-0 items-center justify-center"
              onClick={() => toggleExpand(node.id)}
            >
              {isExpanded ? (
                <ChevronDown className="h-3 w-3" />
              ) : (
                <ChevronRight className="h-3 w-3" />
              )}
            </button>
          ) : (
            <span className="h-4 w-4 shrink-0" />
          )}

          {multiple ? (
            <Checkbox
              checked={selectedSet.has(node.id)}
              onCheckedChange={() => handleCheck(node.id)}
              className="h-3.5 w-3.5"
            />
          ) : (
            <button
              className={cn(
                "flex h-4 w-4 shrink-0 items-center justify-center rounded-sm border",
                selectedSet.has(node.id)
                  ? "bg-primary border-primary text-primary-foreground"
                  : "border-muted-foreground/25"
              )}
              onClick={() => handleCheck(node.id)}
            >
              {selectedSet.has(node.id) && <Check className="h-3 w-3" />}
            </button>
          )}

          <button
            className="flex-1 text-left text-sm truncate"
            onClick={() => handleCheck(node.id)}
          >
            {node.label}
          </button>
        </div>

        {hasChildren && isExpanded && (
          <div>
            {node.children!.map((child) => renderNode(child, depth + 1))}
          </div>
        )}
      </div>
    )
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={(props) => (
          <Button
            {...props}
            variant="outline"
            role="combobox"
            aria-expanded={open}
            disabled={disabled}
            className={cn("w-full justify-between font-normal", className)}
          >
            <span className="truncate">{displayText}</span>
            <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        )}
      />
      <PopoverContent className="w-80 p-0" align="start">
        <ScrollArea className="h-64">
          <div className="p-1">
            {data.map((node) => renderNode(node, 0))}
          </div>
        </ScrollArea>
      </PopoverContent>
    </Popover>
  )
}
