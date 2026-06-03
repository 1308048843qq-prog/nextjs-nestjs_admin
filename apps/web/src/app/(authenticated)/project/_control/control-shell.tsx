"use client"

import { type ReactNode, useState } from "react"
import { useCurrentPageMeta } from "@/hooks/use-current-page-meta"
import { SectionPageLayout } from "@/components/layout/components/section-page-layout"
import { useTranslation } from "react-i18next"
import { ProjectPicker } from "../components/project-picker"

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
  const [projectName, setProjectName] = useState<string | null>(null)

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title icon={PageIcon}>{pageTitle}</SectionPageLayout.Title>
      <SectionPageLayout.Content>
        <div className="space-y-4">
          <div className="bg-card flex flex-wrap items-center gap-2 rounded-lg border p-4">
            <span className="text-sm font-medium">{t("project.fields.projectName")}:</span>
            <ProjectPicker
              value={projectId}
              projectName={projectName}
              onChange={(p) => {
                onProjectChange(p.id)
                setProjectName(p.name)
              }}
              className="w-64"
            />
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
