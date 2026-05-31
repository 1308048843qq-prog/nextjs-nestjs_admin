"use client"

import { useTranslation } from "react-i18next"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Info } from "lucide-react"

const INFO_ITEMS = [
  { labelKey: "dashboard.systemInfo.name", value: "alanbulan-admin" },
  { labelKey: "dashboard.systemInfo.version", value: "v2.0.0" },
  { labelKey: "dashboard.systemInfo.frontend", value: "Next.js 16 + React 19" },
  { labelKey: "dashboard.systemInfo.backend", value: "NestJS 11 + Prisma 7" },
  { labelKey: "dashboard.systemInfo.database", value: "PostgreSQL" },
  { labelKey: "dashboard.systemInfo.cache", value: "Redis" },
]

/**
 * 系统信息面板。
 */
export function SystemInfo() {
  const { t } = useTranslation()

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Info className="h-4 w-4" />
          {t("dashboard.systemInfo.title")}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1">
        <div className="space-y-2.5">
          {INFO_ITEMS.map((item) => (
            <div
              key={item.labelKey}
              className="flex items-center justify-between text-sm"
            >
              <span className="text-muted-foreground">{t(item.labelKey)}</span>
              <span className="font-medium tabular-nums">{item.value}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
