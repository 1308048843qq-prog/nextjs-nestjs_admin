"use client"

import { useTranslation } from "react-i18next"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { Bar, BarChart, CartesianGrid, XAxis, YAxis, Pie, PieChart, Cell, Legend } from "recharts"
import { Activity, CheckCircle, XCircle } from "lucide-react"

const COLORS = {
  success: "hsl(142 71% 45%)",
  fail: "hsl(0 84% 60%)",
  neutral: "hsl(220 9% 90%)",
}

interface JobStats {
  total: number
  successCount: number
  failCount: number
  dailyTrend: Array<{ date: string; success: number; fail: number }>
}

export function JobStats({ stats }: { stats: JobStats | undefined }) {
  const { t } = useTranslation()

  if (!stats) return null

  const pieData = stats.total > 0
    ? [
        { name: t("monitor.job.log.statusNormal"), value: stats.successCount },
        { name: t("monitor.job.log.statusError"), value: stats.failCount },
      ]
    : [{ name: "No Data", value: 1 }]

  const pieConfig: ChartConfig = {
    [t("monitor.job.log.statusNormal")]: { label: t("monitor.job.log.statusNormal"), color: COLORS.success },
    [t("monitor.job.log.statusError")]: { label: t("monitor.job.log.statusError"), color: COLORS.fail },
    "No Data": { label: "No Data", color: COLORS.neutral },
  }

  const barConfig: ChartConfig = {
    success: { label: t("monitor.job.log.statusNormal"), color: COLORS.success },
    fail: { label: t("monitor.job.log.statusError"), color: COLORS.fail },
  }

  return (
    <div className="space-y-4">
      {/* Stat cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardContent className="flex items-center gap-3 pt-4 pb-3">
            <Activity className="h-8 w-8 text-primary" />
            <div>
              <p className="text-xs text-muted-foreground">{t("monitor.job.stats.total")}</p>
              <p className="text-2xl font-bold tabular-nums">{stats.total.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 pt-4 pb-3">
            <CheckCircle className="h-8 w-8 text-emerald-500" />
            <div>
              <p className="text-xs text-muted-foreground">{t("monitor.job.log.statusNormal")}</p>
              <p className="text-2xl font-bold tabular-nums text-emerald-600">{stats.successCount.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex items-center gap-3 pt-4 pb-3">
            <XCircle className="h-8 w-8 text-red-500" />
            <div>
              <p className="text-xs text-muted-foreground">{t("monitor.job.log.statusError")}</p>
              <p className="text-2xl font-bold tabular-nums text-red-600">{stats.failCount.toLocaleString()}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Success/Failure ratio pie */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">{t("monitor.job.stats.ratio")}</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer config={pieConfig} className="h-[220px] w-full">
              <PieChart>
                <ChartTooltip content={<ChartTooltipContent />} />
                <Legend />
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius="80%"
                  innerRadius="50%"
                  paddingAngle={2}
                  strokeWidth={0}
                  label={stats.total > 0}
                >
                  {pieData.map((entry, i) => (
                    <Cell
                      key={i}
                      fill={stats.total > 0 ? (i === 0 ? COLORS.success : COLORS.fail) : COLORS.neutral}
                    />
                  ))}
                </Pie>
              </PieChart>
            </ChartContainer>
          </CardContent>
        </Card>

        {/* 7-day execution trend */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">{t("monitor.job.stats.trend")}</CardTitle>
          </CardHeader>
          <CardContent>
            <ChartContainer config={barConfig} className="h-[220px] w-full">
              <BarChart data={stats.dailyTrend} margin={{ left: 12, right: 12 }}>
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={8}
                  fontSize={11}
                  tickFormatter={(v: string) => (typeof v === "string" && v.length >= 10 ? v.slice(5) : v)}
                />
                <YAxis tickLine={false} axisLine={false} tickMargin={8} fontSize={11} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Legend />
                <Bar dataKey="success" fill="var(--color-success)" radius={[4, 4, 0, 0]} name={t("monitor.job.log.statusNormal")} />
                <Bar dataKey="fail" fill="var(--color-fail)" radius={[4, 4, 0, 0]} name={t("monitor.job.log.statusError")} />
              </BarChart>
            </ChartContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
