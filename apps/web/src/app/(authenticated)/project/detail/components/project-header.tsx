"use client"

import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { ArrowLeft, Play, CheckCircle2, XCircle } from "lucide-react"
import { useDict } from "@/hooks/use-dict"
import { usePermissions } from "@/hooks/use-permissions"
import type { Project } from "@/types/project"

const STATUS_VARIANT: Record<number, string> = {
  0: "bg-muted text-muted-foreground border-transparent",
  1: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  2: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  3: "bg-zinc-500/10 text-zinc-600 border-zinc-500/20",
}

interface ProjectHeaderProps {
  project: Project
  onBack: () => void
  onChangeStatus: (status: number) => void
}

export function ProjectHeader({ project, onBack, onChangeStatus }: ProjectHeaderProps) {
  const { t } = useTranslation()
  const { getLabel: statusLabel } = useDict("project_status")
  const { getLabel: priorityLabel } = useDict("project_priority")
  const { hasPermission } = usePermissions()
  const canEdit = hasPermission("project:project:update")

  const fmt = (d?: string | null) => (d ? new Date(d).toLocaleDateString("zh-CN") : "-")

  return (
    <div className="bg-card rounded-lg border p-4 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={onBack}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <h2 className="text-lg font-bold truncate">{project.name}</h2>
            <Badge className={`text-xs ${STATUS_VARIANT[project.status] ?? ""}`}>
              {statusLabel(project.status)}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground pl-9">
            {project.projectNo} · {priorityLabel(project.priority)}
          </p>
        </div>
        {canEdit && (
          <div className="flex flex-wrap items-center gap-2">
            {project.status === 0 && (
              <Button size="sm" onClick={() => onChangeStatus(1)}>
                <Play className="mr-1.5 h-3.5 w-3.5" />
                {t("project.statusAction.start")}
              </Button>
            )}
            {project.status === 1 && (
              <Button size="sm" onClick={() => onChangeStatus(2)}>
                <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                {t("project.statusAction.complete")}
              </Button>
            )}
            {project.status !== 3 && (
              <Button size="sm" variant="outline" onClick={() => onChangeStatus(3)}>
                <XCircle className="mr-1.5 h-3.5 w-3.5" />
                {t("project.statusAction.close")}
              </Button>
            )}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 text-sm">
        <div>
          <p className="text-muted-foreground">{t("project.fields.owner")}</p>
          <p className="font-medium">{project.ownerName || "-"}</p>
        </div>
        <div>
          <p className="text-muted-foreground">{t("project.fields.planStart")}</p>
          <p className="font-medium">{fmt(project.planStart)}</p>
        </div>
        <div>
          <p className="text-muted-foreground">{t("project.fields.planEnd")}</p>
          <p className="font-medium">{fmt(project.planEnd)}</p>
        </div>
        <div>
          <p className="text-muted-foreground">{t("project.fields.taskStat")}</p>
          <p className="font-medium">
            {project.taskDoneCount ?? 0}/{project.taskCount ?? 0}
          </p>
        </div>
      </div>

      <div className="space-y-1">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">{t("project.fields.progress")}</span>
          <span className="font-medium">{project.progress}%</span>
        </div>
        <Progress value={project.progress} />
      </div>

      {project.description && (
        <div className="text-sm">
          <p className="text-muted-foreground mb-1">{t("project.fields.description")}</p>
          <p className="whitespace-pre-wrap">{project.description}</p>
        </div>
      )}
    </div>
  )
}
