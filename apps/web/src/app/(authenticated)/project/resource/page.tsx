"use client"

import { useState } from "react"
import { useTranslation } from "react-i18next"
import { useQuery } from "@tanstack/react-query"
import { projectResourceApi } from "@/lib/api"
import { useDict } from "@/hooks/use-dict"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { ProjectResourceUtilization } from "@/types/project"
import { ControlShell } from "../_control/control-shell"

export default function ProjectResourcePage() {
  const { t } = useTranslation()
  const { getLabel: roleLabel } = useDict("project_member_role")
  const [projectId, setProjectId] = useState<number | null>(null)

  const { data } = useQuery({
    queryKey: ["project-resource-utilization", projectId],
    queryFn: () => projectResourceApi.utilization(projectId as number),
    enabled: !!projectId,
  })
  const items: ProjectResourceUtilization[] = data?.items || []

  return (
    <ControlShell projectId={projectId} onProjectChange={setProjectId}>
      <div className="bg-card rounded-lg border">
        <div className="text-muted-foreground border-b px-4 py-2 text-xs">
          {t("project.resource.derivedHint")}
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("project.resource.fields.user")}</TableHead>
              <TableHead>{t("project.resource.fields.roleType")}</TableHead>
              <TableHead>{t("project.resource.fields.assignedTasks")}</TableHead>
              <TableHead>{t("project.resource.fields.openTasks")}</TableHead>
              <TableHead>{t("project.resource.fields.overdueTasks")}</TableHead>
              <TableHead>{t("project.resource.fields.doneTasks")}</TableHead>
              <TableHead>{t("project.resource.fields.hours")}</TableHead>
              <TableHead>{t("project.resource.fields.costRate")}</TableHead>
              <TableHead className="text-right">{t("project.resource.fields.laborCost")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="text-muted-foreground h-24 text-center">
                  {projectId ? t("common.noData") : t("project.cost.selectProjectFirst")}
                </TableCell>
              </TableRow>
            ) : (
              items.map((res) => (
                <TableRow key={res.userId}>
                  <TableCell className="font-medium">{res.userName || "-"}</TableCell>
                  <TableCell>{roleLabel(res.roleType)}</TableCell>
                  <TableCell>{res.assignedTasks}</TableCell>
                  <TableCell>{res.openTasks}</TableCell>
                  <TableCell>
                    {res.overdueTasks > 0 ? (
                      <Badge variant="outline" className="border-red-500/20 bg-red-500/10 text-red-600">
                        {res.overdueTasks}
                      </Badge>
                    ) : (
                      0
                    )}
                  </TableCell>
                  <TableCell>{res.doneTasks}</TableCell>
                  <TableCell>{res.hours}</TableCell>
                  <TableCell>{res.costRate}</TableCell>
                  <TableCell className="text-right font-medium">{res.laborCost}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </ControlShell>
  )
}
