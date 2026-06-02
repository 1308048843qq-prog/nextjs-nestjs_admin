"use client"

import { useTranslation } from "react-i18next"
import { useQuery } from "@tanstack/react-query"
import { projectAnalyticsApi } from "@/lib/api"
import { useCurrentPageMeta } from "@/hooks/use-current-page-meta"
import { SectionPageLayout } from "@/components/layout/components/section-page-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
import { HeartPulse, ShieldAlert, ShieldCheck } from "lucide-react"

interface HealthItem {
  projectId: number
  name: string
  score: number
  level: "healthy" | "warning" | "critical"
  metrics: {
    progress: number
    taskTotal: number
    overdue: number
    overdueRate: number
    highRisk: number
    usageRate: number
  }
}
interface CockpitData {
  overview: {
    project: { total: number; active: number; completed: number }
    task: { completionRate: number; overdue: number }
    cost: { totalCost: number; totalBudget: number }
  }
  healthCounts: { healthy: number; warning: number; critical: number }
  healthList: HealthItem[]
}

const LEVEL_STYLES: Record<string, string> = {
  healthy: "border-emerald-500/20 bg-emerald-500/10 text-emerald-600",
  warning: "border-amber-500/20 bg-amber-500/10 text-amber-600",
  critical: "border-red-500/20 bg-red-500/10 text-red-600",
}

export default function ProjectCockpitPage() {
  const { t } = useTranslation()
  const { icon: PageIcon, title: pageTitle } = useCurrentPageMeta()

  const { data } = useQuery<CockpitData>({
    queryKey: ["project-analytics-cockpit"],
    queryFn: () => projectAnalyticsApi.cockpit(),
  })

  const levelLabel = (lvl: string) => t(`project.analytics.health.${lvl}`)
  const scoreColor = (score: number) =>
    score >= 80 ? "text-emerald-600" : score >= 60 ? "text-amber-600" : "text-red-600"

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title icon={PageIcon}>{pageTitle}</SectionPageLayout.Title>
      <SectionPageLayout.Content>
        <div className="space-y-6">
          {/* 健康度计数 */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Card>
              <CardContent className="flex items-center gap-4 py-1">
                <ShieldCheck className="h-8 w-8 text-emerald-600" />
                <div>
                  <div className="text-muted-foreground text-sm">{t("project.analytics.health.healthy")}</div>
                  <div className="text-2xl font-semibold">{data?.healthCounts.healthy ?? 0}</div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center gap-4 py-1">
                <HeartPulse className="h-8 w-8 text-amber-600" />
                <div>
                  <div className="text-muted-foreground text-sm">{t("project.analytics.health.warning")}</div>
                  <div className="text-2xl font-semibold">{data?.healthCounts.warning ?? 0}</div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="flex items-center gap-4 py-1">
                <ShieldAlert className="h-8 w-8 text-red-600" />
                <div>
                  <div className="text-muted-foreground text-sm">{t("project.analytics.health.critical")}</div>
                  <div className="text-2xl font-semibold">{data?.healthCounts.critical ?? 0}</div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* 全局经营指标 */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Card>
              <CardContent className="py-1">
                <div className="text-muted-foreground text-sm">{t("project.analytics.active")}</div>
                <div className="text-xl font-semibold">{data?.overview.project.active ?? 0}</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="py-1">
                <div className="text-muted-foreground text-sm">{t("project.analytics.taskCompletion")}</div>
                <div className="text-xl font-semibold">{data?.overview.task.completionRate ?? 0}%</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="py-1">
                <div className="text-muted-foreground text-sm">{t("project.analytics.overdue")}</div>
                <div className="text-xl font-semibold">{data?.overview.task.overdue ?? 0}</div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="py-1">
                <div className="text-muted-foreground text-sm">{t("project.analytics.budgetUsage")}</div>
                <div className="text-xl font-semibold">
                  {data?.overview.cost.totalCost ?? 0} / {data?.overview.cost.totalBudget ?? 0}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* 项目健康度榜单（按分数升序，最需关注的在前） */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">{t("project.analytics.healthRanking")}</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("project.analytics.fields.project")}</TableHead>
                    <TableHead className="w-40">{t("project.analytics.fields.score")}</TableHead>
                    <TableHead>{t("project.analytics.fields.level")}</TableHead>
                    <TableHead>{t("project.analytics.fields.progress")}</TableHead>
                    <TableHead>{t("project.analytics.fields.overdueRate")}</TableHead>
                    <TableHead>{t("project.analytics.fields.highRisk")}</TableHead>
                    <TableHead>{t("project.analytics.fields.usageRate")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(data?.healthList ?? []).length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-muted-foreground h-24 text-center">
                        {t("common.noData")}
                      </TableCell>
                    </TableRow>
                  ) : (
                    (data?.healthList ?? []).map((h) => (
                      <TableRow key={h.projectId}>
                        <TableCell className="font-medium">{h.name}</TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Progress value={h.score} className="h-2" />
                            <span className={`w-8 text-right text-sm font-semibold ${scoreColor(h.score)}`}>
                              {h.score}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={LEVEL_STYLES[h.level]}>
                            {levelLabel(h.level)}
                          </Badge>
                        </TableCell>
                        <TableCell>{h.metrics.progress}%</TableCell>
                        <TableCell>{h.metrics.overdueRate}%</TableCell>
                        <TableCell>{h.metrics.highRisk}</TableCell>
                        <TableCell>{h.metrics.usageRate}%</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
