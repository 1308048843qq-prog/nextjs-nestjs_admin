"use client"

import { type ReactNode } from "react"
import { useTranslation } from "react-i18next"
import { useQuery } from "@tanstack/react-query"
import { projectApi } from "@/lib/api"
import { useCurrentPageMeta } from "@/hooks/use-current-page-meta"
import { SectionPageLayout } from "@/components/layout/components/section-page-layout"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { Project } from "@/types/project"

interface ControlShellProps {
  projectId: number | null
  onProjectChange: (id: number | null) => void
  /** 右侧工具栏（如新增按钮），仅在已选项目时展示 */
  toolbar?: ReactNode
  /** 已选项目后渲染的主体内容 */
  children: ReactNode
}

/** 管控版各页面通用外壳：标题 + 项目选择器 + 主体 */
export function ControlShell({
  projectId,
  onProjectChange,
  toolbar,
  children,
}: ControlShellProps) {
  const { t } = useTranslation()
  const { icon: PageIcon, title: pageTitle } = useCurrentPageMeta()

  const { data: projectResult } = useQuery({
    queryKey: ["control-projects"],
    queryFn: () => projectApi.list({ page: 1, pageSize: 1000 }),
  })
  const projects: Project[] = projectResult?.items || []

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title icon={PageIcon}>{pageTitle}</SectionPageLayout.Title>
      <SectionPageLayout.Content>
        <div className="space-y-4">
          <div className="bg-card flex flex-wrap items-center gap-2 rounded-lg border p-4">
            <span className="text-sm font-medium">{t("project.fields.projectName")}:</span>
            <Select
              value={projectId != null ? String(projectId) : ""}
              onValueChange={(v: string | null) => onProjectChange(v ? Number(v) : null)}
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
            {projectId != null && <div className="ml-auto flex items-center gap-2">{toolbar}</div>}
          </div>

          {projectId == null ? (
            <div className="text-muted-foreground flex h-60 items-center justify-center">
              {t("project.kanban.selectProjectHint")}
            </div>
          ) : (
            children
          )}
        </div>
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
