"use client"

import { useTranslation } from "react-i18next"
import { useQuery } from "@tanstack/react-query"
import { projectAnalyticsApi } from "@/lib/api"
import { useCurrentPageMeta } from "@/hooks/use-current-page-meta"
import { SectionPageLayout } from "@/components/layout/components/section-page-layout"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  FolderKanban,
  ListChecks,
  AlertTriangle,
  Wallet,
} from "lucide-react"

interface OverviewData {
  project: { total: number; draft: number; active: number; completed: number; closed: number }
  task: { total: number; done: number; overdue: number; completionRate: number }
  risk: { total: number; levelDist: { key: number; count: number }[] }
  cost: { totalHours: number; totalCost: number; totalBudget: number }
}
interface ProgressData {
  distribution: { key: string; count: number }[]
  delayedProjects: { id: number; name: string; progress: number }[]
}
interface CostData {
  byCategory: { category: string; amount: number }[]
}

function StatCard({
  icon: Icon,
  label,
  value,
  sub,
}: {
  icon: React.ElementType
  label: string
  value: string | number
  sub?: string
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-4 py-1">
        <div className="bg-primary/10 text-primary flex h-12 w-12 items-center justify-center rounded-lg">
          <Icon className="h-6 w-6" />
        </div>
        <div>
          <div className="text-muted-foreground text-sm">{label}</div>
          <div className="text-2xl font-semibold">{value}</div>
          {sub ? <div className="text-muted-foreground text-xs">{sub}</div> : null}
        </div>
      </CardContent>
    </Card>
  )
}

export default function ProjectOverviewPage() {
  const { t } = useTranslation()
  const { icon: PageIcon, title: pageTitle } = useCurrentPageMeta()

  const { data: overview } = useQuery<OverviewData>({
    queryKey: ["project-analytics-overview"],
    queryFn: () => projectAnalyticsApi.overview(),
  })
  const { data: progress } = useQuery<ProgressData>({
    queryKey: ["project-analytics-progress"],
    queryFn: () => projectAnalyticsApi.progress(),
  })
  const { data: cost } = useQuery<CostData>({
    queryKey: ["project-analytics-cost"],
    queryFn: () => projectAnalyticsApi.cost(),
  })

  const riskLevelLabels: Record<number, string> = {
    1: t("project.analytics.riskLevel.low"),
    2: t("project.analytics.riskLevel.medium"),
    3: t("project.analytics.riskLevel.high"),
    4: t("project.analytics.riskLevel.severe"),
  }
  const maxDist = Math.max(1, ...(progress?.distribution.map((d) => d.count) ?? [1]))
  const maxCost = Math.max(1, ...(cost?.byCategory.map((c) => c.amount) ?? [1]))

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title icon={PageIcon}>{pageTitle}</SectionPageLayout.Title>
      <SectionPageLayout.Content>
        <div className="space-y-6">
          {/* 关键指标卡 */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <StatCard
              icon={FolderKanban}
              label={t("project.analytics.totalProjects")}
              value={overview?.project.total ?? 0}
              sub={`${t("project.analytics.active")} ${overview?.project.active ?? 0} · ${t("project.analytics.completed")} ${overview?.project.completed ?? 0}`}
            />
            <StatCard
              icon={ListChecks}
              label={t("project.analytics.taskCompletion")}
              value={`${overview?.task.completionRate ?? 0}%`}
              sub={`${t("project.analytics.done")} ${overview?.task.done ?? 0}/${overview?.task.total ?? 0} · ${t("project.analytics.overdue")} ${overview?.task.overdue ?? 0}`}
            />
            <StatCard
              icon={AlertTriangle}
              label={t("project.analytics.totalRisks")}
              value={overview?.risk.total ?? 0}
            />
            <StatCard
              icon={Wallet}
              label={t("project.analytics.budgetUsage")}
              value={`${overview?.cost.totalCost ?? 0} / ${overview?.cost.totalBudget ?? 0}`}
              sub={`${t("project.analytics.totalHours")} ${overview?.cost.totalHours ?? 0}h`}
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* 进度分布 */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t("project.analytics.progressDistribution")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {(progress?.distribution ?? []).map((d) => (
                  <div key={d.key} className="flex items-center gap-3">
                    <span className="text-muted-foreground w-16 text-sm">{d.key}%</span>
                    <div className="bg-muted h-3 flex-1 overflow-hidden rounded-full">
                      <div
                        className="bg-primary h-full rounded-full"
                        style={{ width: `${(d.count / maxDist) * 100}%` }}
                      />
                    </div>
                    <span className="w-8 text-right text-sm">{d.count}</span>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* 风险等级分布 */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t("project.analytics.riskDistribution")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {(overview?.risk.levelDist ?? [])
                  .filter((r) => r.key >= 1)
                  .map((r) => (
                    <div key={r.key} className="flex items-center justify-between">
                      <span className="text-sm">{riskLevelLabels[r.key]}</span>
                      <Badge variant="outline">{r.count}</Badge>
                    </div>
                  ))}
              </CardContent>
            </Card>

            {/* 成本按类别 */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t("project.analytics.costByCategory")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {(cost?.byCategory ?? []).length === 0 ? (
                  <div className="text-muted-foreground text-sm">{t("common.noData")}</div>
                ) : (
                  (cost?.byCategory ?? []).map((c) => (
                    <div key={c.category} className="flex items-center gap-3">
                      <span className="text-muted-foreground w-24 truncate text-sm">{c.category}</span>
                      <div className="bg-muted h-3 flex-1 overflow-hidden rounded-full">
                        <div
                          className="h-full rounded-full bg-emerald-500"
                          style={{ width: `${(c.amount / maxCost) * 100}%` }}
                        />
                      </div>
                      <span className="w-20 text-right text-sm">{c.amount}</span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            {/* 延期项目 */}
            <Card>
              <CardHeader>
                <CardTitle className="text-base">{t("project.analytics.delayedProjects")}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {(progress?.delayedProjects ?? []).length === 0 ? (
                  <div className="text-muted-foreground text-sm">{t("project.analytics.noDelayed")}</div>
                ) : (
                  (progress?.delayedProjects ?? []).map((p) => (
                    <div key={p.id} className="flex items-center justify-between">
                      <span className="truncate text-sm">{p.name}</span>
                      <Badge variant="outline" className="border-red-500/20 bg-red-500/10 text-red-600">
                        {p.progress}%
                      </Badge>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
