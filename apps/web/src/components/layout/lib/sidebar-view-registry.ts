import { type TFunction } from 'i18next'
import type { NavGroup, SidebarView } from '../types'

const SIDEBAR_VIEWS: readonly SidebarView[] = []

export function resolveSidebarView(pathname: string): SidebarView | null {
  return SIDEBAR_VIEWS.find((view) => view.pathPattern.test(pathname)) ?? null
}

export function getNavGroupsForPath(
  pathname: string,
  t: TFunction
): NavGroup[] | null {
  const view = resolveSidebarView(pathname)
  return view ? view.getNavGroups(t) : null
}
