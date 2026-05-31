"use client"

import { useState, useEffect } from "react"
import { useTranslation } from "react-i18next"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Card, CardContent } from "@/components/ui/card"
import { useAuthStore } from "@/stores/auth-store"
import { Sun, Moon, CloudSun } from "lucide-react"

function getGreetingHour(): { text: string; icon: typeof Sun } {
  const hour = new Date().getHours()
  if (hour < 6) return { text: "dashboard.greeting.night", icon: Moon }
  if (hour < 12) return { text: "dashboard.greeting.morning", icon: Sun }
  if (hour < 18) return { text: "dashboard.greeting.afternoon", icon: CloudSun }
  return { text: "dashboard.greeting.evening", icon: Moon }
}

/**
 * 欢迎区域（半宽）：头像 + 问候 + 时钟 + 日期，紧凑布局。
 */
export function WelcomeSection() {
  const { t } = useTranslation()
  const user = useAuthStore((s) => s.auth.user)
  const [time, setTime] = useState(new Date())

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const greeting = getGreetingHour()
  const GreetingIcon = greeting.icon

  const timeStr = time.toLocaleTimeString("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  })

  const dateStr = time.toLocaleDateString("zh-CN", {
    month: "long",
    day: "numeric",
    weekday: "long",
  })

  return (
    <Card>
      <CardContent className="flex items-center gap-4 py-5">
        <Avatar className="h-12 w-12 shrink-0 ring-2 ring-primary/15">
          {user?.avatar && <AvatarImage src={user.avatar} />}
          <AvatarFallback className="text-base font-semibold bg-primary/10">
            {(user?.nickname || user?.username || "U").charAt(0).toUpperCase()}
          </AvatarFallback>
        </Avatar>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            <GreetingIcon className="h-4 w-4 text-amber-500" />
            <h2 className="text-base font-semibold truncate">
              {t(greeting.text)}，{user?.nickname || user?.username || ""}
            </h2>
          </div>
          <p className="text-xs text-muted-foreground">
            {t("dashboard.welcomeDesc")}
          </p>
        </div>

        <div className="text-right shrink-0">
          <div className="text-2xl font-bold tabular-nums tracking-tight">
            {timeStr}
          </div>
          <div className="text-xs text-muted-foreground">{dateStr}</div>
        </div>
      </CardContent>
    </Card>
  )
}
