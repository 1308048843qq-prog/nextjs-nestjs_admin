"use client"

import { useMemo } from "react"
import { usePathname } from "next/navigation"
import { useTranslation } from "react-i18next"
import { useAuthStore, type MenuTreeNode } from "@/stores/auth-store"
import { getIcon } from "@/lib/icon-utils"

/**
 * Reads the current pathname, finds the matching menu item,
 * and returns the icon component + translated title.
 * Used by pages served via static routes (not the catch-all).
 */
export function useCurrentPageMeta() {
  const pathname = usePathname()
  const { t } = useTranslation()
  const { menus } = useAuthStore((s) => s.auth)

  return useMemo(() => {
    const path = pathname.startsWith("/") ? pathname : `/${pathname}`
    const menuItem = findMenuByPath(menus, path)

    if (!menuItem) return { icon: undefined as React.ElementType | undefined, title: "" }

    const IconComponent = menuItem.icon ? getIcon(menuItem.icon) : undefined
    const title = t(menuItem.title) || menuItem.title

    return { icon: IconComponent, title }
  }, [pathname, menus, t])
}

function findMenuByPath(
  menus: MenuTreeNode[],
  path: string
): MenuTreeNode | null {
  for (const menu of menus) {
    if (menu.path === path) return menu
    if (menu.children) {
      const found = findMenuByPath(menu.children, path)
      if (found) return found
    }
  }
  return null
}
