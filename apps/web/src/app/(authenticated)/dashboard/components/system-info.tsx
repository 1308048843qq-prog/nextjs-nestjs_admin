"use client"

import { useTranslation } from "react-i18next"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Info, Database, Server, Globe, HardDrive, MessageSquare, FileText, Shield, Zap, Box } from "lucide-react"

interface TechItem {
  labelKey: string
  value: string
  icon: React.ComponentType<{ className?: string }>
  iconColor: string
}

const TECH_STACK: TechItem[] = [
  { labelKey: "dashboard.tech.frontend", value: "Next.js 16 + React 19", icon: Globe, iconColor: "text-slate-600" },
  { labelKey: "dashboard.tech.ui", value: "shadcn/ui + Tailwind CSS v4", icon: Box, iconColor: "text-cyan-600" },
  { labelKey: "dashboard.tech.backend", value: "NestJS 11.1 + TypeScript 6", icon: Server, iconColor: "text-emerald-600" },
  { labelKey: "dashboard.tech.orm", value: "Prisma 7.8 + PostgreSQL", icon: Database, iconColor: "text-blue-600" },
  { labelKey: "dashboard.tech.cache", value: "Redis 7 (ioredis 5.11)", icon: HardDrive, iconColor: "text-red-500" },
  { labelKey: "dashboard.tech.mq", value: "BullMQ + Redis Streams", icon: MessageSquare, iconColor: "text-violet-600" },
  { labelKey: "dashboard.tech.storage", value: "S3 / Aliyun OSS / MinIO", icon: FileText, iconColor: "text-amber-600" },
  { labelKey: "dashboard.tech.auth", value: "JWT + RSA 2048", icon: Shield, iconColor: "text-rose-600" },
  { labelKey: "dashboard.tech.realtime", value: "WebSocket (ws)", icon: Zap, iconColor: "text-orange-500" },
]

/**
 * 系统信息面板 — 完整技术栈展示。
 */
export function SystemInfo() {
  const { t } = useTranslation()

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Info className="h-4 w-4" />
          {t("dashboard.techStack")}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-1.5">
          {TECH_STACK.map((item) => {
            const Icon = item.icon
            return (
              <div
                key={item.labelKey}
                className="flex items-center gap-2.5 py-1 px-2 rounded-md hover:bg-muted/30 transition-colors"
              >
                <Icon className={`h-3.5 w-3.5 shrink-0 ${item.iconColor}`} />
                <span className="text-xs text-muted-foreground w-16 shrink-0">{t(item.labelKey)}</span>
                <span className="text-xs font-medium tabular-nums flex-1">{item.value}</span>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
