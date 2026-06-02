"use client"

import { useTranslation } from "react-i18next"
import { useQuery } from "@tanstack/react-query"
import { projectResourceApi } from "@/lib/api"
import { useCurrentPageMeta } from "@/hooks/use-current-page-meta"
import { SectionPageLayout } from "@/components/layout/components/section-page-layout"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { ProjectPersonnelLoad } from "@/types/project"

export default function ProjectPersonnelLoadPage() {
  const { t } = useTranslation()
  const { icon: PageIcon, title: pageTitle } = useCurrentPageMeta()

  const { data } = useQuery({
    queryKey: ["project-personnel-load"],
    queryFn: () => projectResourceApi.load(),
  })
  const items: ProjectPersonnelLoad[] = data?.items || []

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title icon={PageIcon}>{pageTitle}</SectionPageLayout.Title>
      <SectionPageLayout.Content>
        <div className="bg-card rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("project.personnelLoad.fields.user")}</TableHead>
                <TableHead>{t("project.personnelLoad.fields.projectCount")}</TableHead>
                <TableHead className="w-64">{t("project.personnelLoad.fields.totalAllocation")}</TableHead>
                <TableHead>{t("project.personnelLoad.fields.projects")}</TableHead>
                <TableHead>{t("project.personnelLoad.fields.status")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-muted-foreground h-24 text-center">
                    {t("common.noData")}
                  </TableCell>
                </TableRow>
              ) : (
                items.map((row) => (
                  <TableRow key={row.userId}>
                    <TableCell className="font-medium">{row.userName || "-"}</TableCell>
                    <TableCell>{row.projectCount}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Progress value={Math.min(row.totalAllocation, 100)} className="h-2" />
                        <span className="w-12 text-right text-sm">{row.totalAllocation}%</span>
                      </div>
                    </TableCell>
                    <TableCell className="max-w-xs truncate text-sm">
                      {row.projects.join("、") || "-"}
                    </TableCell>
                    <TableCell>
                      {row.overloaded ? (
                        <Badge variant="outline" className="border-red-500/20 bg-red-500/10 text-red-600">
                          {t("project.personnelLoad.overloaded")}
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="border-emerald-500/20 bg-emerald-500/10 text-emerald-600">
                          {t("project.personnelLoad.normal")}
                        </Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
