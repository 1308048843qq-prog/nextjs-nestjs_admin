"use client"

import { useTranslation } from "react-i18next"
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
} from "recharts"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import type { LoginTrendPoint } from "./types"

export function LoginTrendChart({
  data,
  variant = "bar",
}: {
  data: LoginTrendPoint[]
  variant?: "bar" | "area"
}) {
  const { t } = useTranslation()

  const config = {
    count: { label: t("dashboard.loginTrend"), color: "var(--primary)" },
  } satisfies ChartConfig

  const formatTick = (value: string) =>
    typeof value === "string" && value.length >= 10 ? value.slice(5) : value

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("dashboard.loginTrend")}</CardTitle>
      </CardHeader>
      <CardContent>
        <ChartContainer
          config={config}
          className="aspect-auto h-[280px] w-full"
        >
          {variant === "area" ? (
            <AreaChart data={data} margin={{ left: 12, right: 12 }}>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                tickFormatter={formatTick}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Area
                dataKey="count"
                type="monotone"
                fill="var(--color-count)"
                fillOpacity={0.25}
                stroke="var(--color-count)"
              />
            </AreaChart>
          ) : (
            <BarChart data={data} margin={{ left: 12, right: 12 }}>
              <CartesianGrid vertical={false} />
              <XAxis
                dataKey="date"
                tickLine={false}
                axisLine={false}
                tickMargin={8}
                tickFormatter={formatTick}
              />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="count" fill="var(--color-count)" radius={4} />
            </BarChart>
          )}
        </ChartContainer>
      </CardContent>
    </Card>
  )
}
