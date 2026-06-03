"use client"

import { useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { useQuery } from "@tanstack/react-query"
import { projectApi } from "@/lib/api"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { FolderOpen, Search, Check } from "lucide-react"
import type { Project, PageResult } from "@/types/project"
import { ProjectGroupTree } from "./project-group-tree"

interface ProjectPickerProps {
  // 当前选中项目（用于在触发按钮上回显名称、列表高亮）
  value: number | null
  projectName?: string | null
  onChange: (project: Project) => void
  className?: string
}

// 项目选择器：用模态对话框完整呈现「左侧项目组树 + 右侧项目列表」，替代下拉框，
// 项目多时仍可按分组归类检索，不至于杂乱。
export function ProjectPicker({ value, projectName, onChange, className }: ProjectPickerProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [groupId, setGroupId] = useState<number | null>(null)
  const [keyword, setKeyword] = useState("")

  const { data: result } = useQuery<PageResult<Project>>({
    queryKey: ["project-picker", groupId, keyword],
    queryFn: () =>
      projectApi.list({
        page: 1,
        pageSize: 200,
        ...(groupId != null ? { groupId } : {}),
        ...(keyword ? { name: keyword } : {}),
      }),
    enabled: open,
  })
  const projects: Project[] = useMemo(() => result?.items ?? [], [result])

  const pick = (p: Project) => {
    onChange(p)
    setOpen(false)
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={() => setOpen(true)}
        className={cn("h-9 justify-start gap-2 font-normal", className)}
      >
        <FolderOpen className="size-4 opacity-70" />
        <span className="truncate">
          {value != null && projectName ? projectName : t("project.picker.placeholder")}
        </span>
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="w-full overflow-hidden sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>{t("project.picker.title")}</DialogTitle>
            <DialogDescription>{t("project.picker.desc")}</DialogDescription>
          </DialogHeader>
          <div className="flex h-[420px] min-w-0 flex-col gap-3 sm:flex-row">
            <ProjectGroupTree
              selectedId={groupId}
              onSelect={setGroupId}
              className="shrink-0 overflow-auto sm:w-56"
            />
            <div className="flex min-w-0 flex-1 flex-col">
              <div className="relative mb-2">
                <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
                <Input
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                  placeholder={t("project.picker.searchPlaceholder")}
                  className="h-9 pl-8"
                />
              </div>
              <div className="bg-card flex-1 overflow-auto rounded-lg border">
                {projects.length ? (
                  projects.map((p) => {
                    const isActive = p.id === value
                    return (
                      <div
                        key={p.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => pick(p)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault()
                            pick(p)
                          }
                        }}
                        className={cn(
                          "flex cursor-pointer items-center gap-2 border-b px-3 py-2.5 text-sm last:border-b-0",
                          isActive ? "bg-primary/10 text-primary" : "hover:bg-muted/40",
                        )}
                      >
                        <span className="text-muted-foreground w-28 shrink-0 truncate font-mono text-xs">
                          {p.projectNo}
                        </span>
                        <span className="min-w-0 flex-1 truncate font-medium">{p.name}</span>
                        {isActive && <Check className="size-4 shrink-0" />}
                      </div>
                    )
                  })
                ) : (
                  <div className="text-muted-foreground flex h-full items-center justify-center text-sm">
                    {t("project.picker.empty")}
                  </div>
                )}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
