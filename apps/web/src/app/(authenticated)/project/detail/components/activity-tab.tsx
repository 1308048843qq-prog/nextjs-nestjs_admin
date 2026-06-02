"use client"

import { useTranslation } from "react-i18next"
import { useQuery } from "@tanstack/react-query"
import { projectApi } from "@/lib/api"
import { Activity } from "lucide-react"
import type { ProjectActivity } from "@/types/project"
import type { SysUser } from "@/types/system"

interface ActivityTabProps {
  projectId: number
  users: SysUser[]
}

export function ActivityTab({ projectId, users }: ActivityTabProps) {
  const { t } = useTranslation()

  const { data: result } = useQuery({
    queryKey: ["project-activities", projectId],
    queryFn: () => projectApi.activities(projectId, { page: 1, pageSize: 50 }),
  })

  const items: ProjectActivity[] = result?.items || []

  const operatorName = (id?: number | null) => {
    if (!id) return t("project.activity.system")
    const u = users.find((x) => x.id === id)
    return u ? u.nickname || u.username : `#${id}`
  }

  const actionLabel = (action: string) => {
    const key = `project.activity.${action}`
    const translated = t(key)
    return translated === key ? action : translated
  }

  return (
    <div className="rounded-lg border p-4">
      {items.length ? (
        <ol className="relative space-y-5 border-l pl-6">
          {items.map((a) => (
            <li key={a.id} className="relative">
              <span className="absolute -left-[1.6rem] flex h-5 w-5 items-center justify-center rounded-full bg-muted">
                <Activity className="h-3 w-3 text-muted-foreground" />
              </span>
              <div className="flex flex-wrap items-center gap-x-2 text-sm">
                <span className="font-medium">{operatorName(a.operatorId)}</span>
                <span className="text-muted-foreground">{actionLabel(a.action)}</span>
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                {a.createdAt ? new Date(a.createdAt).toLocaleString("zh-CN") : ""}
              </p>
            </li>
          ))}
        </ol>
      ) : (
        <p className="py-8 text-center text-sm text-muted-foreground">{t("common.noData")}</p>
      )}
    </div>
  )
}
