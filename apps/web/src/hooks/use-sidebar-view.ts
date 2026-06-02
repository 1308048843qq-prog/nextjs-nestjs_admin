import { useMemo } from 'react'
import { usePathname } from 'next/navigation'
import { useTranslation } from 'react-i18next'
import { useAuthStore } from '@/stores/auth-store'
import { resolveSidebarView } from '@/components/layout/lib/sidebar-view-registry'
import type { NavGroup, ResolvedSidebarView } from '@/components/layout/types'
import { useSidebarConfig } from './use-sidebar-config'
import { useSidebarData } from './use-sidebar-data'

const ROOT_VIEW_KEY = '__root'

export function useSidebarView(): ResolvedSidebarView {
  const { t } = useTranslation()
  const pathname = usePathname()
  const roles = useAuthStore((s) => s.auth.roles)
  const rootSidebarData = useSidebarData()
  const configFilteredRoot = useSidebarConfig(rootSidebarData.navGroups)

  const rootNavGroups = useMemo<NavGroup[]>(() => {
    const isAdmin = roles.includes('admin') || roles.includes('super_admin')
    return configFilteredRoot.filter((group) =>
      group.id === 'admin' ? isAdmin : true
    )
  }, [configFilteredRoot, roles])

  const view = resolveSidebarView(pathname)

  if (view) {
    return {
      key: view.id,
      view,
      navGroups: view.getNavGroups(t),
    }
  }

  return {
    key: ROOT_VIEW_KEY,
    view: null,
    navGroups: rootNavGroups,
  }
}
