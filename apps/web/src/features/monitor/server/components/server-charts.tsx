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
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { Cpu, MemoryStick } from "lucide-react"
import type { ServerInfo } from "../utils"
import { Skeleton } from "@/components/ui/skeleton"
import { motion } from "motion/react"

const MAX_POINTS = 20

function useRollingData<T extends Record<string, number>>(
  snapshot: T | undefined,
  interval: number,
) {
  const dataRef = useRef<Array<T & { time: string }>>([])

  useEffect(() => {
    if (!snapshot) return
    const now = new Date()
    const label = `${now.getHours().toString().padStart(2, "0")}:${now.getMinutes().toString().padStart(2, "0")}:${now.getSeconds().toString().padStart(2, "0")}`
    const point = { ...snapshot, time: label } as T & { time: string }
    dataRef.current = [...dataRef.current.slice(-(MAX_POINTS - 1)), point]
  }, [snapshot, interval])

  return dataRef.current
}

export function ServerCharts({ data }: { data: ServerInfo | undefined }) {
  const { t } = useTranslation()

  const cpuSnapshot = useMemo(
    () => (data ? { usage: data.cpu.usage } : undefined),
    [data],
  )
  const memSnapshot = useMemo(
    () => (data ? { usage: data.memory.usagePercent } : undefined),
    [data],
  )

  const cpuData = useRollingData(cpuSnapshot, 10000)
  const memData = useRollingData(memSnapshot, 10000)

  // 在数据拉取中（React Query 加载期）渲染极具设计感与纵深度的动态星线骨架屏，防止任何布局空白和闪烁
  if (!data) {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="overflow-hidden bg-card border rounded-2xl shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Cpu className="h-4 w-4 text-emerald-500/40 animate-pulse" />
              <Skeleton className="h-4 w-24" />
            </CardTitle>
            <Skeleton className="h-6 w-12" />
          </CardHeader>
          <CardContent>
            <div className="h-[180px] w-full flex flex-col justify-between pt-4 pb-2 relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-t from-background via-emerald-500/[0.015] to-transparent opacity-60 pointer-events-none" />
              
              {/* 模拟 Recharts 的横向虚线参考线 */}
              <div className="w-full h-px bg-muted/60 animate-pulse" />
              <div className="w-full h-px bg-muted/60 animate-pulse" />
              <div className="w-full h-px bg-muted/60 animate-pulse" />
              <div className="w-full h-px bg-muted/60 animate-pulse" />

              {/* 使用 SVG 贝塞尔曲线模拟呼吸波动中的真实图表波形占位 */}
              <svg className="absolute inset-0 h-full w-full opacity-[0.06]" viewBox="0 0 100 100" preserveAspectRatio="none">
                <motion.path 
                  d="M0,80 Q20,35 40,65 T80,25 T100,45" 
                  fill="none" 
                  stroke="var(--primary)" 
                  strokeWidth="3.5"
                  animate={{ opacity: [0.3, 0.7, 0.3], pathLength: [0.95, 1, 0.95] }}
                  transition={{ duration: 2.0, repeat: Infinity, ease: "easeInOut" }}
                />
              </svg>

              <div className="flex justify-between items-center text-[10px] text-muted-foreground/30 font-mono mt-2 px-1">
                <Skeleton className="h-3 w-8" />
                <Skeleton className="h-3 w-8" />
                <Skeleton className="h-3 w-8" />
                <Skeleton className="h-3 w-8" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="overflow-hidden bg-card border rounded-2xl shadow-sm">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <MemoryStick className="h-4 w-4 text-blue-500/40 animate-pulse" />
              <Skeleton className="h-4 w-20" />
            </CardTitle>
            <Skeleton className="h-6 w-12" />
          </CardHeader>
          <CardContent>
            <div className="h-[180px] w-full flex flex-col justify-between pt-4 pb-2 relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-t from-background via-blue-500/[0.015] to-transparent opacity-60 pointer-events-none" />
              
              <div className="w-full h-px bg-muted/60 animate-pulse" />
              <div className="w-full h-px bg-muted/60 animate-pulse" />
              <div className="w-full h-px bg-muted/60 animate-pulse" />
              <div className="w-full h-px bg-muted/60 animate-pulse" />

              <svg className="absolute inset-0 h-full w-full opacity-[0.06]" viewBox="0 0 100 100" preserveAspectRatio="none">
                <motion.path 
                  d="M0,70 Q25,85 50,45 T90,55 T100,25" 
                  fill="none" 
                  stroke="var(--primary)" 
                  strokeWidth="3.5"
                  animate={{ opacity: [0.3, 0.7, 0.3], pathLength: [0.95, 1, 0.95] }}
                  transition={{ duration: 2.0, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
                />
              </svg>

              <div className="flex justify-between items-center text-[10px] text-muted-foreground/30 font-mono mt-2 px-1">
                <Skeleton className="h-3 w-8" />
                <Skeleton className="h-3 w-8" />
                <Skeleton className="h-3 w-8" />
                <Skeleton className="h-3 w-8" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const cpuConfig: ChartConfig = {
    usage: { label: t("monitor.server.cpuUsage"), color: "hsl(142 71% 45%)" },
  }
  const memConfig: ChartConfig = {
    usage: { label: t("monitor.server.memoryUsed"), color: "hsl(217 91% 60%)" },
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <Cpu className="h-4 w-4 text-emerald-500" />
            {t("monitor.server.cpuUsage")}
          </CardTitle>
          {data && (
            <span className="text-lg font-bold tabular-nums text-emerald-600">
              {data.cpu.usage}%
            </span>
          )}
        </CardHeader>
        <CardContent>
          <ChartContainer config={cpuConfig} className="h-[180px] w-full">
            <AreaChart data={cpuData} margin={{ left: -20, right: 12, top: 4, bottom: 0 }}>
              <defs>
                <linearGradient id="cpuGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-usage)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="var(--color-usage)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="time" tickLine={false} axisLine={false} tickMargin={8} fontSize={11} />
              <YAxis domain={[0, 100]} tickLine={false} axisLine={false} tickMargin={8} fontSize={11} tickFormatter={(v) => `${v}%`} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Area type="monotone" dataKey="usage" stroke="var(--color-usage)" fill="url(#cpuGrad)" strokeWidth={2} dot={false} isAnimationActive={false} />
            </AreaChart>
          </ChartContainer>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium flex items-center gap-2">
            <MemoryStick className="h-4 w-4 text-blue-500" />
            {t("monitor.server.memory")}
          </CardTitle>
          {data && (
            <span className="text-lg font-bold tabular-nums text-blue-600">
              {data.memory.usagePercent}%
            </span>
          )}
        </CardHeader>
        <CardContent>
          <ChartContainer config={memConfig} className="h-[180px] w-full">
            <AreaChart data={memData} margin={{ left: -20, right: 12, top: 4, bottom: 0 }}>
              <defs>
                <linearGradient id="memGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="var(--color-usage)" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="var(--color-usage)" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis dataKey="time" tickLine={false} axisLine={false} tickMargin={8} fontSize={11} />
              <YAxis domain={[0, 100]} tickLine={false} axisLine={false} tickMargin={8} fontSize={11} tickFormatter={(v) => `${v}%`} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Area type="monotone" dataKey="usage" stroke="var(--color-usage)" fill="url(#memGrad)" strokeWidth={2} dot={false} isAnimationActive={false} />
            </AreaChart>
          </ChartContainer>
        </CardContent>
      </Card>
    </div>
  )
}
