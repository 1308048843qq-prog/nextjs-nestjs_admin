"use client"

import { useRouter } from "next/navigation"
import { useTranslation } from "react-i18next"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Users,
  Shield,
  LayoutList,
  Settings,
  Clock,
  Server,
  FileText,
  BookOpen,
  HardDrive,
  Bell,
  MessageSquare,
  Building2,
  Wifi,
} from "lucide-react"

const LINKS = [
  { icon: Users, path: "/system/user", titleKey: "menuTitles.user", color: "bg-blue-500/10 text-blue-600" },
  { icon: Shield, path: "/system/role", titleKey: "menuTitles.role", color: "bg-emerald-500/10 text-emerald-600" },
  { icon: LayoutList, path: "/system/menu", titleKey: "menuTitles.menu", color: "bg-violet-500/10 text-violet-600" },
  { icon: Settings, path: "/system/config", titleKey: "menuTitles.config", color: "bg-amber-500/10 text-amber-600" },
  { icon: Clock, path: "/monitor/job", titleKey: "menuTitles.job", color: "bg-pink-500/10 text-pink-600" },
  { icon: Server, path: "/monitor/server", titleKey: "menuTitles.server", color: "bg-cyan-500/10 text-cyan-600" },
  { icon: BookOpen, path: "/system/dict", titleKey: "menuTitles.dict", color: "bg-indigo-500/10 text-indigo-600" },
  { icon: FileText, path: "/system/notice", titleKey: "menuTitles.notice", color: "bg-rose-500/10 text-rose-600" },
  { icon: Bell, path: "/monitor/online", titleKey: "menuTitles.online", color: "bg-teal-500/10 text-teal-600" },
]

/**
 * 快捷入口：9 个图标卡片（3x3 网格），填满空间。
 */
export function QuickLinks() {
  const { t } = useTranslation()
  const router = useRouter()

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">{t("dashboard.quickLinks")}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-9 gap-2">
          {LINKS.map((link) => {
            const Icon = link.icon
            return (
              <button
                key={link.path}
                onClick={() => router.push(link.path)}
                className="flex flex-col items-center gap-1.5 rounded-lg p-2.5 hover:bg-muted/50 transition-colors group"
              >
                <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${link.color} transition-transform group-hover:scale-110`}>
                  <Icon className="h-5 w-5" />
                </div>
                <span className="text-xs font-medium text-center leading-tight">
                  {t(link.titleKey)}
                </span>
              </button>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
