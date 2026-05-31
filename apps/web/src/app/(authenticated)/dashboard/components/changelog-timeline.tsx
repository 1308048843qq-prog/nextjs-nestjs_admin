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
 * 更新日志时间线 — 从 git log 动态获取。
 */
export function ChangelogTimeline() {
  const { t } = useTranslation()

  const { data = [], isLoading } = useQuery<ChangelogEntry[]>({
    queryKey: ["dashboard-changelog"],
    queryFn: () => dashboardApi.changelog(),
  })

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          {t("dashboard.changelog")}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 min-h-0">
        {isLoading ? (
          <div className="flex items-center justify-center py-8 text-muted-foreground text-sm">
            <RefreshCw className="h-4 w-4 animate-spin mr-2" />
            {t("common.loading")}
          </div>
        ) : data.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground text-sm">
            {t("common.noData")}
          </div>
        ) : (
          <ScrollArea className="h-[260px]">
            <div className="relative pl-6 space-y-4">
              {/* 竖线 */}
              <div className="absolute left-[7px] top-1 bottom-1 w-px bg-border" />

              {data.map((entry, idx) => (
                <div key={idx} className="relative">
                  {/* 节点 */}
                  <div className="absolute -left-6 top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-primary/10 border-2 border-primary">
                    <GitCommitHorizontal className="h-2 w-2 text-primary" />
                  </div>

                  <div>
                    <div className="flex items-baseline gap-2 mb-1">
                      <span className="text-xs font-mono text-muted-foreground">{entry.version}</span>
                      <span className="text-xs text-muted-foreground">{entry.date}</span>
                    </div>
                    <ul className="list-disc list-inside text-xs text-muted-foreground space-y-0.5">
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
