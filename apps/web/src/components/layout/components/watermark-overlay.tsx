"use client"

import * as React from "react"
import { useSystemConfigStore } from "@/stores/system-config-store"
import { useAuthStore } from "@/stores/auth-store"
import { usePublicConfig } from "@/hooks/use-public-config"

function buildText(
  type: string | undefined,
  customText: string | undefined,
  username: string,
  siteName: string,
): string {
  switch (type) {
    case "custom":
      return customText || siteName || username
    case "sitename":
      return siteName
    case "username_time": {
      const date = new Date().toISOString().slice(0, 10)
      return username ? `${username} ${date}` : date
    }
    case "username":
    default:
      return username
  }
}

/**
 * 全屏水印层：读取系统设置组的水印配置（经 system-config-store）+ 当前登录用户名。
 * 用 canvas 生成旋转文本平铺为背景，整体不可交互（pointer-events-none）。
 * 颜色取中性灰，明暗主题下均可见；浓淡由 opacity 控制。
 */
export function WatermarkOverlay() {
  // 触发公开配置加载（命中缓存即复用），并把水印写入 store。
  usePublicConfig()

  const watermark = useSystemConfigStore((s) => s.config.watermark)
  const systemName = useSystemConfigStore((s) => s.config.systemName)
  const user = useAuthStore((s) => s.auth.user)
  const username = user?.nickname || user?.display_name || user?.username || ""

  const text = React.useMemo(
    () =>
      buildText(
        watermark?.type,
        watermark?.customText,
        username,
        systemName,
      ).trim(),
    [watermark?.type, watermark?.customText, username, systemName],
  )

  const dataUrl = React.useMemo(() => {
    if (typeof document === "undefined" || !text) return ""
    const tile = 260
    const height = 170
    const canvas = document.createElement("canvas")
    canvas.width = tile
    canvas.height = height
    const ctx = canvas.getContext("2d")
    if (!ctx) return ""
    ctx.clearRect(0, 0, tile, height)
    ctx.translate(tile / 2, height / 2)
    ctx.rotate((-22 * Math.PI) / 180)
    ctx.font =
      "14px ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif"
    ctx.fillStyle = "#888888"
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillText(text, 0, 0)
    return canvas.toDataURL("image/png")
  }, [text])

  if (!watermark?.enabled || !text || !dataUrl) return null

  return (
    <div
      aria-hidden
      data-slot="watermark-overlay"
      className="pointer-events-none fixed inset-0 z-[60] select-none"
      style={{
        backgroundImage: `url(${dataUrl})`,
        backgroundRepeat: "repeat",
        opacity: watermark.opacity ?? 0.08,
      }}
    />
  )
}
