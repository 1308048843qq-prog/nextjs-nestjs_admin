"use client"

import { useTranslation } from "react-i18next"
import { useQuery } from "@tanstack/react-query"
import { dashboardApi } from "@/lib/api"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { GitCommitHorizontal, RefreshCw } from "lucide-react"

interface ChangelogEntry {
  date: string
  version: string
  changes: string[]
}

/**
 * 更新日志时间线 — 从 git log 动态获取，限制卡片高度不撑高容器。
 */
export function ChangelogTimeline() {
  const { t } = useTranslation()

  const { data = [], isLoading } = useQuery<ChangelogEntry[]>({
    queryKey: ["dashboard-changelog"],
    queryFn: () => dashboardApi.changelog(),
  })

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{t("dashboard.changelog")}</CardTitle>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center py-6 text-muted-foreground text-sm">
            <RefreshCw className="h-4 w-4 animate-spin mr-2" />
            {t("common.loading")}
          </div>
        ) : data.length === 0 ? (
          <div className="text-center py-6 text-muted-foreground text-sm">
            {t("common.noData")}
          </div>
        ) : (
          <ScrollArea className="h-[280px] pr-2">
            <div className="relative pl-5 space-y-3">
              {/* 竖线 */}
              <div className="absolute left-[5px] top-1 bottom-1 w-px bg-border" />

              {data.map((entry, idx) => (
                <div key={idx} className="relative">
                  {/* 节点 */}
                  <div className="absolute -left-5 top-1 flex h-3 w-3 items-center justify-center rounded-full bg-primary/15 border-[1.5px] border-primary" />

                  <div>
                    <div className="flex items-baseline gap-2 mb-0.5">
                      <span className="text-[11px] font-mono text-primary/80 font-medium">{entry.version}</span>
                      <span className="text-[11px] text-muted-foreground">{entry.date}</span>
                    </div>
                    <ul className="list-disc list-inside text-xs text-muted-foreground/80 space-y-0 leading-relaxed">
                      {entry.changes.map((change, ci) => (
                        <li key={ci}>{change}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  )
}
