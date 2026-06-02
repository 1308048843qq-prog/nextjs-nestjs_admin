"use client"

import { useState } from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { projectApi, projectTaskApi } from "@/lib/api"
import { useCurrentPageMeta } from "@/hooks/use-current-page-meta"
import { useDict } from "@/hooks/use-dict"
import { SectionPageLayout } from "@/components/layout/components/section-page-layout"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { GripVertical } from "lucide-react"
import type { Project, ProjectTask } from "@/types/project"

// 看板列：与 task_status 字典保持一致（0 待处理 / 1 进行中 / 2 已完成 / 3 已关闭）
const COLUMNS = [0, 1, 2, 3]

const COLUMN_ACCENT: Record<number, string> = {
  0: "border-t-muted-foreground/40",
  1: "border-t-blue-500",
  2: "border-t-emerald-500",
  3: "border-t-zinc-400",
}

const PRIORITY_VARIANT: Record<number, string> = {
  1: "bg-muted text-muted-foreground border-transparent",
  2: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  3: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  4: "bg-red-500/10 text-red-600 border-red-500/20",
}

export default function ProjectKanbanPage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { getLabel: statusLabel } = useDict("task_status")
  const { getLabel: priorityLabel } = useDict("project_priority")
  const { icon: PageIcon, title: pageTitle } = useCurrentPageMeta()

  const [projectId, setProjectId] = useState<number | null>(null)
  const [dragId, setDragId] = useState<number | null>(null)
  const [overCol, setOverCol] = useState<number | null>(null)

  const { data: projectResult } = useQuery({
    queryKey: ["kanban-projects"],
    queryFn: () => projectApi.list({ page: 1, pageSize: 1000 }),
  })
  const projects: Project[] = projectResult?.items || []

  const { data: taskResult } = useQuery({
    queryKey: ["kanban-tasks", projectId],
    queryFn: () => projectTaskApi.list({ projectId, page: 1, pageSize: 500 }),
    enabled: !!projectId,
  })
  const tasks: ProjectTask[] = taskResult?.items || []

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: number }) =>
      projectTaskApi.changeStatus(id, status),
    onSuccess: () => {
      toast.success(t("project.msg.taskStatusUpdated"))
      queryClient.invalidateQueries({ queryKey: ["kanban-tasks", projectId] })
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.updateFail")),
  })

  const handleDrop = (status: number) => {
    setOverCol(null)
    if (dragId == null) return
    const task = tasks.find((x) => x.id === dragId)
    setDragId(null)
    if (!task || task.status === status) return
    statusMutation.mutate({ id: task.id, status })
  }

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title icon={PageIcon}>{pageTitle}</SectionPageLayout.Title>
      <SectionPageLayout.Content>
        <div className="space-y-4">
          <div className="bg-card flex items-center gap-2 rounded-lg border p-4">
            <span className="text-sm font-medium">{t("project.fields.projectName")}:</span>
            <Select
              value={projectId != null ? String(projectId) : ""}
              onValueChange={(v: string | null) => setProjectId(v ? Number(v) : null)}
            >
              <SelectTrigger className="h-9 w-64">
                <SelectValue placeholder={t("project.kanban.selectProject")} />
              </SelectTrigger>
              <SelectContent>
                {projects.map((p) => (
                  <SelectItem key={p.id} value={String(p.id)}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {projectId == null ? (
            <div className="flex h-60 items-center justify-center text-muted-foreground">
              {t("project.kanban.selectProjectHint")}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {COLUMNS.map((col) => {
                const colTasks = tasks.filter((tk) => tk.status === col)
                return (
                  <div
                    key={col}
                    onDragOver={(e) => { e.preventDefault(); setOverCol(col) }}
                    onDragLeave={() => setOverCol((c) => (c === col ? null : c))}
                    onDrop={() => handleDrop(col)}
                    className={`rounded-lg border bg-muted/30 ${overCol === col ? "ring-2 ring-primary/40" : ""}`}
                  >
                    <div className={`flex items-center justify-between border-t-4 ${COLUMN_ACCENT[col]} rounded-t-lg px-3 py-2`}>
                      <span className="text-sm font-medium">{statusLabel(col)}</span>
                      <Badge variant="secondary" className="text-xs">{colTasks.length}</Badge>
                    </div>
                    <div className="min-h-[200px] space-y-2 p-2">
                      {colTasks.map((tk) => (
                        <Card
                          key={tk.id}
                          draggable
                          onDragStart={() => setDragId(tk.id)}
                          onDragEnd={() => setDragId(null)}
                          className={`cursor-grab gap-2 p-3 active:cursor-grabbing ${dragId === tk.id ? "opacity-50" : ""}`}
                        >
                          <div className="flex items-start gap-1.5">
                            <GripVertical className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                            <span className="text-sm font-medium leading-snug">{tk.title}</span>
                          </div>
                          <div className="flex items-center justify-between pl-5">
                            <Badge className={`text-xs ${PRIORITY_VARIANT[tk.priority] ?? ""}`}>
                              {priorityLabel(tk.priority)}
                            </Badge>
                            <span className="text-xs text-muted-foreground">{tk.assigneeName || "-"}</span>
                          </div>
                        </Card>
                      ))}
                      {colTasks.length === 0 && (
                        <div className="py-6 text-center text-xs text-muted-foreground">
                          {t("common.noData")}
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
