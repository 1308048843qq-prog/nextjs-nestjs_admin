"use client"

import { useTranslation } from "react-i18next"
import { useQuery } from "@tanstack/react-query"
import { sysServerApi, sysCacheApi } from "@/lib/api"
import { ServerMetrics } from "./components/server-metrics"
import { CacheMetrics } from "./components/cache-metrics"
import { CacheKeysManager } from "./components/cache-keys-manager"
import { SshServerManager } from "./components/ssh-server-manager"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Cpu, Database, Terminal, RefreshCw } from "lucide-react"
import type { ServerInfo, CacheInfo } from "./utils"

export default function ServerMonitorPage() {
  const { t } = useTranslation()

  // 1. 本机系统资源监控数据
  const { data: server, isLoading: serverLoading, refetch: refetchServer, isRefetching: isRefetchingServer } = useQuery<ServerInfo>({
    queryKey: ["sys-server"],
    queryFn: () => sysServerApi.get(),
    refetchInterval: 10000, // 指标缩短为10秒轮询
  })

  // 2. 本机缓存 Redis 统计数据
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
    <div className="space-y-6 max-w-[1600px] mx-auto transition-all duration-300">
      {/* Tabs 面板导航 */}
      <Tabs defaultValue="metrics" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3 max-w-[600px] h-10 p-1 bg-muted/60 backdrop-blur rounded-xl">
          <TabsTrigger value="metrics" className="flex items-center gap-1.5 py-1.5 rounded-lg text-sm transition-all">
            <Cpu className="h-4 w-4" />
            指标与性能监控
          </TabsTrigger>
          <TabsTrigger value="cache-keys" className="flex items-center gap-1.5 py-1.5 rounded-lg text-sm transition-all">
            <Database className="h-4 w-4" />
            缓存 Keys 清查
          </TabsTrigger>
          <TabsTrigger value="ssh-servers" className="flex items-center gap-1.5 py-1.5 rounded-lg text-sm transition-all">
            <Terminal className="h-4 w-4" />
            SSH 远程服务器管理
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: 本机性能与缓存性能统计指标 */}
        <TabsContent value="metrics" className="space-y-6 focus-visible:outline-none focus-visible:ring-0">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold tracking-tight flex items-center gap-2">
              <Cpu className="h-5 w-5 text-primary" />
              主机与内存吞吐看板
            </h2>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefreshMetrics}
              disabled={serverLoading || cacheLoading || isRefreshing}
              className="h-8"
            >
              <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
              手动刷新指标
            </Button>
          </div>

          <div className="grid gap-6">
            {/* 系统服务指标 */}
            <div className="bg-card border rounded-2xl p-5 shadow-sm space-y-4">
              <div className="border-b pb-2">
                <h3 className="text-lg font-medium">{t("monitor.server.title")}</h3>
                <p className="text-xs text-muted-foreground">{t("monitor.server.desc")}</p>
              </div>
              {serverLoading && !server ? (
                <div className="py-8 text-center text-muted-foreground text-sm flex items-center justify-center gap-2">
                  <RefreshCw className="h-4 w-4 animate-spin text-primary" />
                  加载中...
                </div>
              ) : server ? (
                <ServerMetrics data={server} />
              ) : (
                <div className="py-8 text-center text-muted-foreground text-sm">暂无性能数据</div>
              )}
            </div>

            {/* 缓存服务指标 */}
            <div className="bg-card border rounded-2xl p-5 shadow-sm space-y-4">
              <div className="border-b pb-2">
                <h3 className="text-lg font-medium">{t("monitor.cache.title")}</h3>
                <p className="text-xs text-muted-foreground">{t("monitor.cache.desc")}</p>
              </div>
              {cacheLoading && !cache ? (
                <div className="py-8 text-center text-muted-foreground text-sm flex items-center justify-center gap-2">
                  <RefreshCw className="h-4 w-4 animate-spin text-primary" />
                  加载中...
                </div>
              ) : cache ? (
                <CacheMetrics data={cache} />
              ) : (
                <div className="py-8 text-center text-muted-foreground text-sm">暂无缓存统计</div>
              )}
            </div>
          </div>
        </TabsContent>

        {/* Tab 2: 缓存 Key 查询与管理 */}
        <TabsContent value="cache-keys" className="space-y-4 focus-visible:outline-none focus-visible:ring-0">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-semibold tracking-tight">缓存 Keys 清查与深度分析</h2>
            <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full font-mono">
              REDIS INSTANCE
            </span>
          </div>
          <CacheKeysManager />
        </TabsContent>

        {/* Tab 3: SSH 远程服务器管理 */}
        <TabsContent value="ssh-servers" className="space-y-4 focus-visible:outline-none focus-visible:ring-0">
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-semibold tracking-tight">远程 SSH 节点集中看板</h2>
            <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full font-mono">
              TCP PROBING
            </span>
          </div>
          <SshServerManager />
        </TabsContent>
      </Tabs>
    </div>
  )
}

// 模拟缺失的 Button 导入，为防错误，我们使用内建引入或显式从 ui 导入
import { Button } from "@/components/ui/button"
