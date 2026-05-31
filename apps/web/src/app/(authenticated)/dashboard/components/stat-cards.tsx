"use client"

import { useTranslation } from "react-i18next"
import { Users, ShieldCheck, Building2, Wifi, ScrollText } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import type { DashboardStats } from "./types"

export function StatCards({ stats }: { stats: DashboardStats }) {
  const { t } = useTranslation()

  const cards = [
    {
      title: t("dashboard.totalUsers"),
      value: stats.totalUsers,
      icon: Users,
      iconBg: "bg-blue-500/10",
      iconColor: "text-blue-600",
    },
    {
      title: t("dashboard.totalRoles"),
      value: stats.totalRoles,
      icon: ShieldCheck,
      iconBg: "bg-emerald-500/10",
      iconColor: "text-emerald-600",
    },
    {
      title: t("dashboard.totalDepts"),
      value: stats.totalDepts,
      icon: Building2,
      iconBg: "bg-violet-500/10",
      iconColor: "text-violet-600",
    },
    {
      title: t("dashboard.onlineUsers"),
      value: stats.onlineCount,
      icon: Wifi,
      iconBg: "bg-amber-500/10",
      iconColor: "text-amber-600",
    },
    {
      title: t("dashboard.todayOperations"),
      value: stats.todayOperLogCount,
      icon: ScrollText,
      iconBg: "bg-pink-500/10",
      iconColor: "text-pink-600",
    },
  ]

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
      {cards.map((c) => {
        const Icon = c.icon
        return (
          <Card key={c.title}>
            <CardContent className="flex items-center gap-4 py-5">
              <div className={`flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-xl ${c.iconBg}`}>
                <Icon className={`h-6 w-6 ${c.iconColor}`} />
              </div>
              <div>
                <div className="text-[28px] font-bold leading-tight tabular-nums">
                  {(c.value ?? 0).toLocaleString()}
                </div>
                <div className="text-sm text-muted-foreground mt-0.5">
                  {c.title}
                </div>
              </div>
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
