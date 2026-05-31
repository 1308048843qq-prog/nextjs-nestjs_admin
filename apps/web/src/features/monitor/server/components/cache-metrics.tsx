"use client"

import { useTranslation } from "react-i18next"
import { Database, Gauge } from "lucide-react"
import { MetricCard, MetricRow } from "./metric-card"
import { formatUptime, type CacheInfo } from "../utils"

function num(v: string | number | undefined): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

export function CacheMetrics({ data }: { data: CacheInfo }) {
  const { t } = useTranslation()
  const info = data.info ?? {}

  const hits = num(info.keyspace_hits)
  const misses = num(info.keyspace_misses)
  const hitRate =
    hits + misses > 0 ? ((hits / (hits + misses)) * 100).toFixed(2) + "%" : "-"

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {/* Redis 基本信息 */}
      <MetricCard title={t("monitor.cache.title")} icon={Database}>
        <MetricRow
          label={t("monitor.cache.redisVersion")}
          value={info.redis_version ?? "-"}
        />
        <MetricRow
          label={t("monitor.cache.uptime")}
          value={formatUptime(num(info.uptime_in_seconds))}
        />
        <MetricRow
          label={t("monitor.cache.connectedClients")}
          value={info.connected_clients ?? "-"}
        />
        <MetricRow
          label={t("monitor.cache.memoryUsed")}
          value={info.used_memory_human ?? "-"}
        />
        <MetricRow
          label={t("monitor.cache.memoryPeak")}
          value={info.used_memory_peak_human ?? "-"}
        />
        <MetricRow
          label={t("monitor.cache.fragmentation")}
          value={info.mem_fragmentation_ratio ?? "-"}
        />
        <MetricRow label={t("monitor.cache.dbSize")} value={data.dbSize} />
      </MetricCard>

      {/* 命中与吞吐统计 */}
      <MetricCard title={t("monitor.cache.opsPerSec")} icon={Gauge}>
        <MetricRow
          label={t("monitor.cache.totalCommands")}
          value={info.total_commands_processed ?? "-"}
        />
        <MetricRow
          label={t("monitor.cache.opsPerSec")}
          value={info.instantaneous_ops_per_sec ?? "-"}
        />
        <MetricRow
          label={t("monitor.cache.keyspaceHits")}
          value={hits}
        />
        <MetricRow
          label={t("monitor.cache.keyspaceMisses")}
          value={misses}
        />
        <MetricRow label={t("monitor.cache.hitRate")} value={hitRate} />
      </MetricCard>
    </div>
  )
}
