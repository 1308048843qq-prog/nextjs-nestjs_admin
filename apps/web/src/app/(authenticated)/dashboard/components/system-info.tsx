"use client"

import { useTranslation } from "react-i18next"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { MetricRow } from "@/features/monitor/server/components/metric-card"
import { Info, Cpu, Database, Globe, Layers } from "lucide-react"

/**
 * 系统信息面板：展示系统名称、版本、技术栈等信息。
 * 数据来自 /api/status 公开配置。
 */
export function SystemInfo() {
  const { t } = useTranslation()

  const infoItems = [
    { label: t("dashboard.systemInfo.name"), value: "Mars Admin" },
    { label: t("dashboard.systemInfo.version"), value: "v2.0.0" },
    { label: t("dashboard.systemInfo.frontend"), value: "Next.js 16 + React 19" },
    { label: t("dashboard.systemInfo.backend"), value: "NestJS 11 + Prisma 7" },
    { label: t("dashboard.systemInfo.database"), value: "PostgreSQL" },
    { label: t("dashboard.systemInfo.cache"), value: "Redis" },
  ]

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Info className="h-4 w-4" />
          {t("dashboard.systemInfo.title")}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2.5">
        {infoItems.map((item) => (
          <MetricRow key={item.label} label={item.label} value={item.value} />
        ))}
      </CardContent>
    </Card>
  )
}
