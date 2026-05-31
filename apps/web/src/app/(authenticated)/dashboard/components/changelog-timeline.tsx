"use client"

import { useTranslation } from "react-i18next"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Timeline } from "@/components/shared/timeline"
import { FileText } from "lucide-react"

const CHANGELOG = [
  {
    version: "v2.0.0",
    date: "2026-05",
    changes: ["从 Java Spring Boot 全栈迁移到 NestJS + Next.js", "多租户数据隔离", "配置中心 14 组完整实现"],
  },
  {
    version: "v1.0.7",
    date: "2025-12",
    changes: ["定时任务新增调度日志查看功能", "缓存监控新增 ECharts 统计图", "优化统计卡片样式"],
  },
  {
    version: "v1.0.6",
    date: "2025-11",
    changes: ["实现登录日志和操作日志记录", "新增 API 访问统计监控", "优化文件管理上传体验"],
  },
  {
    version: "v1.0.5",
    date: "2025-10",
    changes: ["新增即时通讯功能", "支持群聊与私聊", "WebSocket 实时消息推送"],
  },
  {
    version: "v1.0.4",
    date: "2025-09",
    changes: ["新增系统通知公告", "支持邮件/短信多通道推送", "完善权限管理体系"],
  },
]

/**
 * 更新日志时间线。
 */
export function ChangelogTimeline() {
  const { t } = useTranslation()

  const items = CHANGELOG.map((entry) => ({
    time: entry.version,
    title: entry.date,
    content: (
      <ul className="list-disc list-inside space-y-0.5 text-xs">
        {entry.changes.map((change, idx) => (
          <li key={idx}>{change}</li>
        ))}
      </ul>
    ),
    icon: FileText,
  }))

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">{t("dashboard.changelog")}</CardTitle>
      </CardHeader>
      <CardContent>
        <Timeline items={items} />
      </CardContent>
    </Card>
  )
}
