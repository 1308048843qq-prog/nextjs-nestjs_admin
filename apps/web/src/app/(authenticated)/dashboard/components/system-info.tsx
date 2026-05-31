"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Info, Database, Server, Globe, HardDrive, MessageSquare, FileText, Shield, Zap, Box } from "lucide-react"

interface TechItem {
  label: string
  value: string
  icon: React.ComponentType<{ className?: string }>
  iconColor: string
}

const TECH_STACK: TechItem[] = [
  { label: "前端框架", value: "Next.js 16 + React 19", icon: Globe, iconColor: "text-slate-600" },
  { label: "UI 组件", value: "shadcn/ui + Tailwind CSS v4", icon: Box, iconColor: "text-cyan-600" },
  { label: "后端框架", value: "NestJS 11.1 + TypeScript 6", icon: Server, iconColor: "text-emerald-600" },
  { label: "ORM", value: "Prisma 7.8 + PostgreSQL", icon: Database, iconColor: "text-blue-600" },
  { label: "缓存", value: "Redis 7 (ioredis 5.11)", icon: HardDrive, iconColor: "text-red-500" },
  { label: "消息队列", value: "BullMQ + Redis Streams", icon: MessageSquare, iconColor: "text-violet-600" },
  { label: "对象存储", value: "S3 / Aliyun OSS / MinIO", icon: FileText, iconColor: "text-amber-600" },
  { label: "认证鉴权", value: "JWT + RSA 2048 加密", icon: Shield, iconColor: "text-rose-600" },
  { label: "实时通讯", value: "WebSocket (ws) 原生", icon: Zap, iconColor: "text-orange-500" },
]

/**
 * 系统信息面板 — 完整技术栈展示。
 */
export function SystemInfo() {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Info className="h-4 w-4" />
          技术栈
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-1.5">
          {TECH_STACK.map((item) => {
            const Icon = item.icon
            return (
              <div
                key={item.label}
                className="flex items-center gap-2.5 py-1 px-2 rounded-md hover:bg-muted/30 transition-colors"
              >
                <Icon className={`h-3.5 w-3.5 shrink-0 ${item.iconColor}`} />
                <span className="text-xs text-muted-foreground w-16 shrink-0">{item.label}</span>
                <span className="text-xs font-medium tabular-nums flex-1">{item.value}</span>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
