"use client"

import { useRef, useEffect, useMemo } from "react"
import { useTranslation } from "react-i18next"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { Area, AreaChart, CartesianGrid, XAxis, YAxis, Pie, PieChart, Cell } from "recharts"
import { Database, Gauge, Heart, Users } from "lucide-react"
import type { CacheInfo } from "../utils"

const MAX_POINTS = 20

function useRollingData<T extends Record<string, number>>(
  snapshot: T | undefined,
  _interval: number,
) {
  const dataRef = useRef<Array<T & { time: string }>>([])

  useEffect(() => {
    if (!snapshot) return
    const now = new Date()
    const label = `${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}:${now.getSeconds().toString().padStart(2, "0")}`
    const point = { ...snapshot, time: label } as T & { time: string }
    dataRef.current = [...dataRef.current.slice(-(MAX_POINTS - 1)), point]
  }, [snapshot, _interval])

  return dataRef.current
}

function num(v: string | number | undefined): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

export function CacheCharts({ data }: { data: CacheInfo | undefined }) {
  const { t } = useTranslation()
  const info = data?.info ?? {}

  // QPS snapshot
  const qpsSnapshot = useMemo(() => {
    if (!data) return undefined
    return { qps: num(info.instantaneous_ops_per_sec) }
  }, [data, info.instantaneous_ops_per_sec])

  // Hit rate snapshot
  const hitSnapshot = useMemo(() => {
    if (!data) return undefined
    const hits = num(info.keyspace_hits)
    const misses = num(info.keyspace_misses)
    const total = hits + misses
    return { rate: total > 0 ? Number(((hits / total) * 100).toFixed(1)) : 0 }
  }, [data, info.keyspace_hits, info.keyspace_misses])

  // Connection count snapshot
  const connSnapshot = useMemo(() => {
    if (!data) return undefined
    return { connections: num(info.connected_clients) }
  }, [data, info.connected_clients])

  const qpsData = useRollingData(qpsSnapshot, 10000)
  const hitData = useRollingData(hitSnapshot, 10000)
  const connData = useRollingData(connSnapshot, 10000)

  // Memory donut data
  const usedMemory = num(info.used_memory)
  const maxMemory = info.maxmemory_human ? num(info.maxmemory_human) : 0
  const memPercent = maxMemory > 0 ? Number(((usedMemory / maxMemory) * 100).toFixed(1)) : 0
  const donutData = maxMemory > 0
    ? [
        { name: "used", value: usedMemory },
        { name: "free", value: Math.max(0, maxMemory - usedMemory) },
      ]
    : [{ name: "no-limit", value: 1 }]

  const donutConfig: ChartConfig = {
    used: { label: t("monitor.cache.memoryUsed"), color: "hsl(142 71% 45%)" },
    free: { label: "Available", color: "hsl(220 9% 90%)" },
    "no-limit": { label: "N/A", color: "hsl(220 9% 90%)" },
  }

  const qpsConfig: ChartConfig = {
    qps: { label: t("monitor.cache.opsPerSec"), color: "hsl(142 71% 45%)" },
  }
  const hitConfig: ChartConfig = {
    rate: { label: t("monitor.cache.hitRate"), color: "hsl(217 91% 60%)" },
  }
  const connConfig: ChartConfig = {
    connections: { label: t("monitor.cache.connectedClients"), color: "hsl(25 95% 53%)" },
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {/* Memory donut */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Database className="h-4 w-4 text-emerald-500" />
            {t("monitor.cache.memoryUsed")}
          </CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center">
          <ChartContainer config={donutConfig} className="h-[140px] w-full max-w-[180px]">
            <PieChart>
              <ChartTooltip content={<ChartTooltipContent />} />
              <Pie data={donutData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius="85%" innerRadius="60%" paddingAngle={2} strokeWidth={0}>
                <Cell fill="var(--color-used)" />
                {donutData.length > 1 && <Cell fill="var(--color-free)" />}
              </Pie>
            </PieChart>
          </ChartContainer>
          <span className="text-lg font-bold tabular-nums text-emerald-600">
            {maxMemory > 0 ? `${memPercent}%` : info.used_memory_human ?? "-"}
          </span>
          <span className="text-xs text-muted-foreground">
            {info.used_memory_human ?? "-"} / {(!info.maxmemory_human || info.maxmemory_human === "0B" || info.maxmemory === 0 || info.maxmemory === "0") ? t("monitor.cache.unlimited") : info.maxmemory_human}
          </span>
        </CardContent>
      </Card>

      {/* QPS trend */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Gauge className="h-4 w-4 text-emerald-500" />
            {t("monitor.cache.opsPerSec")}
          </CardTitle>
          <span className="text-lg font-bold tabular-nums text-emerald-600">
            {info.instantaneous_ops_per_sec ?? "-"}
          </span>
        </CardHeader>
        <CardContent>
          <ChartContainer config={qpsConfig} className="h-[140px] w-full">
            <AreaChart data={qpsData} margin={{ left: -20, right: 12, top: 4, bottom: 0 }}>
              <defs>
                <linearGradient id="qpsGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-qps)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="var(--color-qps)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="time" tickLine={false} axisLine={false} tickMargin={8} fontSize={10} />
              <YAxis tickLine={false} axisLine={false} tickMargin={8} fontSize={10} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Area type="monotone" dataKey="qps" stroke="var(--color-qps)" fill="url(#qpsGrad)" strokeWidth={2} dot={false} isAnimationActive={false} />
            </AreaChart>
          </ChartContainer>
        </CardContent>
      </Card>

      {/* Hit rate trend */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Heart className="h-4 w-4 text-blue-500" />
            {t("monitor.cache.hitRate")}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ChartContainer config={hitConfig} className="h-[140px] w-full">
            <AreaChart data={hitData} margin={{ left: -20, right: 12, top: 4, bottom: 0 }}>
              <defs>
                <linearGradient id="hitGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-rate)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="var(--color-rate)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="time" tickLine={false} axisLine={false} tickMargin={8} fontSize={10} />
              <YAxis domain={[0, 100]} tickLine={false} axisLine={false} tickMargin={8} fontSize={10} tickFormatter={(v) => `${v}%`} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Area type="monotone" dataKey="rate" stroke="var(--color-rate)" fill="url(#hitGrad)" strokeWidth={2} dot={false} isAnimationActive={false} />
            </AreaChart>
          </ChartContainer>
        </CardContent>
      </Card>

      {/* Connection count trend */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Users className="h-4 w-4 text-orange-500" />
            {t("monitor.cache.connectedClients")}
          </CardTitle>
          <span className="text-lg font-bold tabular-nums text-orange-600">
            {info.connected_clients ?? "-"}
          </span>
        </CardHeader>
        <CardContent>
          <ChartContainer config={connConfig} className="h-[140px] w-full">
            <AreaChart data={connData} margin={{ left: -20, right: 12, top: 4, bottom: 0 }}>
              <defs>
                <linearGradient id="connGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-connections)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="var(--color-connections)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="time" tickLine={false} axisLine={false} tickMargin={8} fontSize={10} />
              <YAxis tickLine={false} axisLine={false} tickMargin={8} fontSize={10} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Area type="monotone" dataKey="connections" stroke="var(--color-connections)" fill="url(#connGrad)" strokeWidth={2} dot={false} isAnimationActive={false} />
            </AreaChart>
          </ChartContainer>
        </CardContent>
      </Card>
    </div>
  )
}
