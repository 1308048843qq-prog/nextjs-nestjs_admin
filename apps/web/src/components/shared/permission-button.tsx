"use client"

import type { ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { usePermissions } from "@/hooks/use-permissions"

interface PermissionButtonProps extends React.ComponentProps<typeof Button> {
  /** 权限编码，如 "system:user:add" */
  permission: string
  /** 无权限时的回退内容，默认不渲染 */
  fallback?: ReactNode
  children: ReactNode
}

/**
 * 权限按钮：有权限时渲染 Button，无权限时渲染 fallback（默认隐藏）。
 * super_admin 角色自动放行。
 */
export function PermissionButton({
  permission,
  fallback = null,
  children,
  ...props
}: PermissionButtonProps) {
  const { hasPermission } = usePermissions()

  if (!hasPermission(permission)) {
    return <>{fallback}</>
  }

  return <Button {...props}>{children}</Button>
}
