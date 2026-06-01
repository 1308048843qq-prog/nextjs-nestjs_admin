"use client"

import { useTranslation } from "react-i18next"
import { useQuery } from "@tanstack/react-query"
import { sysServerApi, sysCacheApi } from "@/lib/api"
import { useCurrentPageMeta } from "@/hooks/use-current-page-meta"
import { SectionPageLayout } from "@/components/layout/components/section-page-layout"
import { ServerMetrics } from "@/features/monitor/server/components/server-metrics"
import { ServerCharts } from "@/features/monitor/server/components/server-charts"
import { CacheCharts } from "@/features/monitor/server/components/cache-charts"
import { CacheMetrics } from "@/features/monitor/server/components/cache-metrics"
import { CacheKeysManager } from "@/features/monitor/server/components/cache-keys-manager"
import { SshServerManager } from "@/features/monitor/server/components/ssh-server-manager"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Cpu, Database, Terminal, RefreshCw } from "lucide-react"
import type { ServerInfo, CacheInfo } from "@/features/monitor/server/utils"

export default function ServerMonitorPage() {
  const { t } = useTranslation()
  const { icon: PageIcon, title: pageTitle } = useCurrentPageMeta()

  const { data: server, isLoading: serverLoading, refetch: refetchServer, isRefetching: isRefetchingServer } = useQuery<ServerInfo>({
    queryKey: ["sys-server"],
    queryFn: () => sysServerApi.get(),
    refetchInterval: 10000,
  })

  const { data: cache, isLoading: cacheLoading, refetch: refetchCache, isRefetching: isRefetchingCache } = useQuery<CacheInfo>({
    queryKey: ["sys-cache"],
    queryFn: () => sysCacheApi.get(),
    refetchInterval: 10000,
  })

  const handleRefreshMetrics = () => {
    refetchServer()
    refetchCache()
  }

  const isRefreshing = isRefetchingServer || isRefetchingCache

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title icon={PageIcon}>{pageTitle}</SectionPageLayout.Title>
      <SectionPageLayout.Actions>
        <Button
          variant="outline"
          size="sm"
          onClick={handleRefreshMetrics}
          disabled={serverLoading || cacheLoading || isRefreshing}
          className="h-8"
        >
          <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
          {t("monitor.server.refresh")}
        </Button>
      </SectionPageLayout.Actions>
      <SectionPageLayout.Content>
        <div className="space-y-6 max-w-[1600px] mx-auto">
          <Tabs defaultValue="metrics" className="space-y-4">
            <TabsList className="flex w-fit items-center gap-1 h-10 p-1 bg-muted/60 backdrop-blur rounded-xl">
              <TabsTrigger value="metrics" className="flex items-center gap-1.5 px-4.5 py-1 rounded-lg text-sm transition-all">
                <Cpu className="h-4 w-4" />
                {t("monitor.server.tabs.metrics")}
              </TabsTrigger>
              <TabsTrigger value="cache-keys" className="flex items-center gap-1.5 px-4.5 py-1 rounded-lg text-sm transition-all">
                <Database className="h-4 w-4" />
                {t("monitor.server.tabs.cacheKeys")}
              </TabsTrigger>
              <TabsTrigger value="ssh-servers" className="flex items-center gap-1.5 px-4.5 py-1 rounded-lg text-sm transition-all">
                <Terminal className="h-4 w-4" />
                {t("monitor.server.tabs.ssh")}
              </TabsTrigger>
            </TabsList>

            <TabsContent value="metrics" className="space-y-6 focus-visible:outline-none focus-visible:ring-0">
              <div className="grid gap-6">
                <ServerCharts data={server} />

                <div className="bg-card border rounded-2xl p-5 shadow-sm space-y-4">
                  <div className="border-b pb-2">
                    <h3 className="text-lg font-medium">{t("monitor.server.title")}</h3>
                    <p className="text-xs text-muted-foreground">{t("monitor.server.desc")}</p>
                  </div>
                  {serverLoading && !server ? (
                    <div className="py-8 text-center text-muted-foreground text-sm flex items-center justify-center gap-2">
                      <RefreshCw className="h-4 w-4 animate-spin text-primary" />
                      {t("common.loading")}
                    </div>
                  ) : server ? (
                    <ServerMetrics data={server} />
                  ) : (
                    <div className="py-8 text-center text-muted-foreground text-sm">{t("monitor.server.noData")}</div>
                  )}
                </div>

                <CacheCharts data={cache} />

                <div className="bg-card border rounded-2xl p-5 shadow-sm space-y-4">
                  <div className="border-b pb-2">
                    <h3 className="text-lg font-medium">{t("monitor.cache.title")}</h3>
                    <p className="text-xs text-muted-foreground">{t("monitor.cache.desc")}</p>
                  </div>
                  {cacheLoading && !cache ? (
                    <div className="py-8 text-center text-muted-foreground text-sm flex items-center justify-center gap-2">
                      <RefreshCw className="h-4 w-4 animate-spin text-primary" />
                      {t("common.loading")}
                    </div>
                  ) : cache ? (
                    <CacheMetrics data={cache} />
                  ) : (
                    <div className="py-8 text-center text-muted-foreground text-sm">{t("monitor.cache.noData")}</div>
                  )}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="cache-keys" className="space-y-4 focus-visible:outline-none focus-visible:ring-0">
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-semibold tracking-tight">{t("monitor.server.cacheKeysTitle")}</h2>
                <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full font-mono">
                  REDIS INSTANCE
                </span>
              </div>
              <CacheKeysManager />
            </TabsContent>

            <TabsContent value="ssh-servers" className="space-y-4 focus-visible:outline-none focus-visible:ring-0">
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-semibold tracking-tight">{t("monitor.server.sshTitle")}</h2>
                <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full font-mono">
                  TCP PROBING
                </span>
              </div>
              <SshServerManager />
            </TabsContent>
          </Tabs>
        </div>
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
