import { type TFunction } from 'i18next'

type BaseNavItem = {
  title: string
  badge?: string
  icon?: React.ElementType
  activeUrls?: string[]
  configUrls?: string[]
}

export type NavLink = BaseNavItem & {
  url: string
  external?: boolean
  items?: never
  type?: never
}

export type NavCollapsible = BaseNavItem & {
  items: (BaseNavItem & { url: string; external?: boolean })[]
  url?: never
  type?: never
}

export type NavChatPresets = BaseNavItem & {
  type: 'chat-presets'
  url?: never
  items?: never
}

export type NavItem = NavCollapsible | NavLink | NavChatPresets

export type NavGroup = {
  id?: string
  title: string
  items: NavItem[]
}

export type SidebarData = {
  navGroups: NavGroup[]
}

export type TopNavLink = {
  title: string
  href: string
  isActive?: boolean
  disabled?: boolean
  requiresAuth?: boolean
  external?: boolean
}

export type SidebarViewParent = {
  to: string
  label: string
}

export type SidebarView = {
  id: string
  pathPattern: RegExp
  parent: SidebarViewParent
  getNavGroups: (t: TFunction) => NavGroup[]
}

export type ResolvedSidebarView = {
  key: string
  view: SidebarView | null
  navGroups: NavGroup[]
}
