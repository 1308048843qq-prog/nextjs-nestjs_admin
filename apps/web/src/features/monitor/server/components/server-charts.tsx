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
