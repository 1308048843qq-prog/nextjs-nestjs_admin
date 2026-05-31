"use client"

import { useTranslation } from "react-i18next"
import { useQuery } from "@tanstack/react-query"
import { dashboardApi } from "@/lib/api"
import { useCurrentPageMeta } from "@/hooks/use-current-page-meta"
import { SectionPageLayout } from "@/components/layout/components/section-page-layout"
import { StatCards } from "../components/stat-cards"
import { LoginTrendChart } from "../components/login-trend-chart"
import type { DashboardStats } from "../components/types"

export default function DashboardAnalyticsPage() {
  const { t } = useTranslation()
  const { icon: PageIcon, title: pageTitle } = useCurrentPageMeta()

  const { data, isLoading } = useQuery<DashboardStats>({
    queryKey: ["dashboard-stats"],
    queryFn: () => dashboardApi.stats(),
  })

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title icon={PageIcon}>{pageTitle}</SectionPageLayout.Title>
      <SectionPageLayout.Content>
      {isLoading && !data ? (
        <p className="text-muted-foreground text-sm">{t("common.loading")}</p>
      ) : data ? (
        <div className="space-y-4">
          <StatCards stats={data} />
          <LoginTrendChart data={data.loginTrend ?? []} variant="area" />
        </div>
      ) : (
        <p className="text-muted-foreground text-sm">{t("common.noData")}</p>
      )}
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
