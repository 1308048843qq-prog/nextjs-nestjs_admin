"use client"

import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

export interface TimelineItem {
  time: string
  title: string
  content?: ReactNode
  icon?: React.ComponentType<{ className?: string }>
}

/**
 * 垂直时间线组件。
 * 左侧时间 + 连接线 + 右侧内容卡片。
 */
export function Timeline({ items }: { items: TimelineItem[] }) {
  return (
    <div className="relative space-y-0 pl-28">
      {/* 竖线 */}
      <div className="absolute left-[104px] top-2 bottom-2 w-px bg-border" />

      {items.map((item, idx) => {
        const Icon = item.icon
        return (
          <div key={idx} className="relative flex items-start gap-4 pb-8 last:pb-0">
            {/* 时间 */}
            <div className="absolute left-0 w-24 text-right">
              <span className="text-xs text-muted-foreground tabular-nums">
                {item.time}
              </span>
            </div>

            {/* 节点 */}
            <div className="absolute left-[100px] z-10 flex h-4 w-4 items-center justify-center rounded-full bg-primary/10 border-2 border-primary">
              {Icon && <Icon className="h-2 w-2 text-primary" />}
            </div>

            {/* 内容 */}
            <div className="ml-32 flex-1">
              <h4 className="text-sm font-medium">{item.title}</h4>
              {item.content && (
                <div className="mt-1 text-sm text-muted-foreground">
                  {item.content}
                </div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
