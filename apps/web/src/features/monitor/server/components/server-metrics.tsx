"use client"

import { useTranslation } from "react-i18next"
import { Cpu, MemoryStick, HardDrive, Server, Activity } from "lucide-react"
import { MetricCard, MetricRow, UsageBar } from "./metric-card"
import { formatBytes, formatUptime, type ServerInfo } from "../utils"

export function ServerMetrics({ data }: { data: ServerInfo }) {
  const { t } = useTranslation()

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {/* CPU */}
      <MetricCard title={t("monitor.server.cpu")} icon={Cpu}>
        <UsageBar label={t("monitor.server.cpuUsage")} percent={data.cpu.usage} />
        <MetricRow label={t("monitor.server.cpuModel")} value={data.cpu.model} />
        <MetricRow label={t("monitor.server.cores")} value={data.cpu.cores} />
      </MetricCard>

      {/* 内存 */}
      <MetricCard title={t("monitor.server.memory")} icon={MemoryStick}>
        <UsageBar
          label={t("monitor.server.usage")}
          percent={data.memory.usagePercent}
        />
        <MetricRow
          label={t("monitor.server.memoryUsed")}
          value={formatBytes(data.memory.used)}
        />
        <MetricRow
          label={t("monitor.server.memoryTotal")}
          value={formatBytes(data.memory.total)}
        />
        <MetricRow
          label={t("monitor.server.memoryFree")}
          value={formatBytes(data.memory.free)}
        />
      </MetricCard>

      {/* 磁盘 */}
      <MetricCard title={t("monitor.server.disk")} icon={HardDrive}>
        {data.disk ? (
          <>
            <UsageBar
              label={t("monitor.server.usage")}
              percent={data.disk.usagePercent}
            />
            <MetricRow
              label={t("monitor.server.diskUsed")}
              value={formatBytes(data.disk.used)}
            />
            <MetricRow
              label={t("monitor.server.diskTotal")}
              value={formatBytes(data.disk.total)}
            />
          </>
        ) : (
          <p className="text-muted-foreground text-sm">{t("common.noData")}</p>
        )}
      </MetricCard>

      {/* 系统信息 */}
      <MetricCard title={t("monitor.server.system")} icon={Server}>
        <MetricRow
          label={t("monitor.server.platform")}
          value={`${data.sys.platform} ${data.sys.release}`}
        />
        <MetricRow label={t("monitor.server.arch")} value={data.sys.arch} />
        <MetricRow
          label={t("monitor.server.hostname")}
          value={data.sys.hostname}
        />
        <MetricRow
          label={t("monitor.server.nodeVersion")}
          value={data.sys.nodeVersion}
        />
      </MetricCard>

      {/* 进程 */}
      <MetricCard title={t("monitor.server.process")} icon={Activity}>
        <MetricRow
          label={t("monitor.server.processUptime")}
          value={formatUptime(data.process.uptime)}
        />
        <MetricRow label="PID" value={data.process.pid} />
        <MetricRow label="RSS" value={formatBytes(data.process.rss)} />
        <MetricRow label="Heap" value={formatBytes(data.process.heapUsed)} />
        <MetricRow
          label={t("monitor.server.loadAvg")}
          value={
            data.loadAvg?.length
              ? data.loadAvg.map((n) => n.toFixed(2)).join(" / ")
              : "-"
          }
        />
      </MetricCard>
    </div>
  )
}
