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
        {/* ① 欢迎 + 轮播 */}
        <div className="flex gap-5 mb-5">
          <div className="flex-1 min-w-0">
            <WelcomeSection />
          </div>
          <div className="w-[380px] shrink-0 hidden lg:block">
            <HeroCarousel />
          </div>
        </div>

        {/* ② 统计卡片 */}
        {isLoading && !data ? (
          <p className="text-muted-foreground text-sm mb-5">{t("common.loading")}</p>
        ) : data ? (
          <div className="mb-5">
            <StatCards stats={data} />
          </div>
        ) : null}

        {/* ③ 快捷入口 — 全宽紧凑，不和任何东西抢高度 */}
        <div className="mb-5">
          <QuickLinks />
        </div>

        {/* ④ 更新日志 + 系统信息：并排，各自独立高度 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5 items-start">
          <ChangelogTimeline />
          <SystemInfo />
        </div>

        {/* ⑤ 登录趋势 */}
        {data && (
          <div className="mb-5">
            <LoginTrendChart data={data.loginTrend ?? []} variant="bar" />
          </div>
        )}

        {/* ⑥ 最近登录 */}
        {data && <RecentLoginsTable items={data.recentLogins ?? []} />}
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
