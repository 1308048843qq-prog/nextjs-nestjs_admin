"use client"

import { useTranslation } from "react-i18next"
import { useQuery } from "@tanstack/react-query"
import { dashboardApi } from "@/lib/api"
import { useCurrentPageMeta } from "@/hooks/use-current-page-meta"
import { SectionPageLayout } from "@/components/layout/components/section-page-layout"
import { StatCards } from "../components/stat-cards"
import { LoginTrendChart } from "../components/login-trend-chart"
import { RecentLoginsTable } from "../components/recent-logins-table"
import { WelcomeSection } from "../components/welcome-section"
import { QuickLinks } from "../components/quick-links"
import { HeroCarousel } from "../components/hero-carousel"
import { SystemInfo } from "../components/system-info"
import { ChangelogTimeline } from "../components/changelog-timeline"
import type { DashboardStats } from "../components/types"

export default function DashboardOverviewPage() {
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
        {/* 欢迎 + 轮播：flex 布局，左侧 flex:1 右侧固定宽度 */}
        <div className="flex gap-5 mb-5">
          <div className="flex-1 min-w-0">
            <WelcomeSection />
          </div>
          <div className="w-[380px] shrink-0 hidden lg:block">
            <HeroCarousel />
          </div>
        </div>

        {/* 统计卡片：4 列横排 */}
        {isLoading && !data ? (
          <p className="text-muted-foreground text-sm mb-5">{t("common.loading")}</p>
        ) : data ? (
          <div className="mb-5">
            <StatCards stats={data} />
          </div>
        ) : (
          <p className="text-muted-foreground text-sm mb-5">{t("common.noData")}</p>
        )}

        {/* 快捷入口 + 更新日志：2 列，各自独立高度 */}
        <div className="flex flex-col lg:flex-row gap-5 mb-5">
          <div className="w-full lg:w-1/2">
            <QuickLinks />
          </div>
          <div className="w-full lg:w-1/2">
            <ChangelogTimeline />
          </div>
        </div>

        {/* 系统信息 + 登录趋势：2 列 */}
        <div className="grid gap-5 grid-cols-1 lg:grid-cols-2 mb-5">
          <SystemInfo />
          {data && <LoginTrendChart data={data.loginTrend ?? []} variant="bar" />}
        </div>

        {/* 最近登录 */}
        {data && <RecentLoginsTable items={data.recentLogins ?? []} />}
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
