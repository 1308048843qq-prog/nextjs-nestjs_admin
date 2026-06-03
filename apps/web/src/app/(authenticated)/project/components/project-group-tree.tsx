"use client"

import { useState } from "react"
import { useTranslation } from "react-i18next"
import { useQuery } from "@tanstack/react-query"
import { projectGroupApi } from "@/lib/api"
import { cn } from "@/lib/utils"
import { ChevronRight, ChevronDown, FolderTree, LayoutList } from "lucide-react"
import type { ProjectGroup } from "@/types/project"

interface ProjectGroupTreeProps {
  // 当前选中的分组 id；null 表示「全部」
  selectedId: number | null
  onSelect: (id: number | null) => void
  className?: string
}

// 可复用的项目组左侧树：列表页用于筛选，详情页用于定位/切换当前项目所属分组
export function ProjectGroupTree({ selectedId, onSelect, className }: ProjectGroupTreeProps) {
  const { t } = useTranslation()
  const [expanded, setExpanded] = useState<Set<number>>(new Set())

  const { data: tree = [] } = useQuery<ProjectGroup[]>({
    queryKey: ["project-group-tree"],
    queryFn: () => projectGroupApi.tree(),
  })

  const toggle = (id: number) =>
    setExpanded((s) => {
      const next = new Set(s)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const renderNode = (node: ProjectGroup, depth: number): React.ReactNode => {
    const children = node.children ?? []
    const hasChildren = children.length > 0
    const isOpen = expanded.has(node.id)
    const isActive = selectedId === node.id
    return (
      <div key={node.id}>
        <div
          role="button"
          tabIndex={0}
          onClick={() => onSelect(node.id)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault()
              onSelect(node.id)
            }
          }}
          className={cn(
            "group flex cursor-pointer items-center gap-1.5 rounded-md py-1.5 pr-2 text-sm",
            isActive ? "bg-primary/10 text-primary font-medium" : "hover:bg-muted/60",
          )}
          style={{ paddingLeft: `${depth * 16 + 6}px` }}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              if (hasChildren) toggle(node.id)
            }}
            className="text-muted-foreground flex size-4 shrink-0 items-center justify-center"
          >
            {hasChildren ? (
              isOpen ? <ChevronDown className="size-3.5" /> : <ChevronRight className="size-3.5" />
            ) : (
              <span className="size-1 rounded-full bg-current opacity-40" />
            )}
          </button>
          <FolderTree className="size-3.5 shrink-0 opacity-70" />
          <span className="truncate">{node.name}</span>
          <span className="text-muted-foreground ml-auto pl-2 text-xs tabular-nums">
            {node.projectCount ?? 0}
          </span>
        </div>
        {hasChildren && isOpen && <div>{children.map((c) => renderNode(c, depth + 1))}</div>}
      </div>
    )
  }

  return (
    <div className={cn("bg-card rounded-lg border p-2", className)}>
      <div
        role="button"
        tabIndex={0}
        onClick={() => onSelect(null)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault()
            onSelect(null)
          }
        }}
        className={cn(
          "flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1.5 text-sm",
          selectedId === null ? "bg-primary/10 text-primary font-medium" : "hover:bg-muted/60",
        )}
      >
        <LayoutList className="size-3.5 shrink-0 opacity-70" />
        <span>{t("project.group.all")}</span>
      </div>
      {tree.length > 0 && (
        <div className="mt-1 border-t pt-1">{tree.map((node) => renderNode(node, 0))}</div>
      )}
    </div>
  )
}
