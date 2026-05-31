import { useMemo } from 'react'
import { useAuthStore } from '@/stores/auth-store'
import type { NavGroup, NavItem } from '@/components/layout/types'

type SidebarSectionConfig = {
  enabled: boolean
  [key: string]: boolean
}

type SidebarModulesAdminConfig = Record<string, SidebarSectionConfig>
type SidebarModulesUserConfig = SidebarModulesAdminConfig | null

const DEFAULT_SIDEBAR_MODULES: SidebarModulesAdminConfig = {
  chat: { enabled: true, playground: true, chat: true },
  console: { enabled: true, detail: true, token: true, log: true, midjourney: true, task: true },
  personal: { enabled: true, topup: true, personal: true },
  admin: { enabled: true, channel: true, models: true, redemption: true, user: true, setting: true, subscription: true },
}

const mergeWithDefaultSidebarModules = (config: SidebarModulesAdminConfig): SidebarModulesAdminConfig => {
  const merged: SidebarModulesAdminConfig = { ...config }
  Object.entries(DEFAULT_SIDEBAR_MODULES).forEach(([sectionKey, defaultSection]) => {
    const existingSection = merged[sectionKey]
    if (!existingSection) {
      merged[sectionKey] = { ...defaultSection }
      return
    }
    merged[sectionKey] = { ...defaultSection, ...existingSection }
    Object.keys(defaultSection).forEach((moduleKey) => {
      if (merged[sectionKey][moduleKey] === undefined) {
        merged[sectionKey][moduleKey] = defaultSection[moduleKey]
      }
    })
  })
  return merged
}

const URL_TO_CONFIG_MAP: Record<string, { section: string; module: string }> = {
  '/playground': { section: 'chat', module: 'playground' },
  '/dashboard': { section: 'console', module: 'detail' },
  '/dashboard/overview': { section: 'console', module: 'detail' },
  '/dashboard/models': { section: 'console', module: 'detail' },
  '/keys': { section: 'console', module: 'token' },
  '/usage-logs': { section: 'console', module: 'log' },
  '/usage-logs/common': { section: 'console', module: 'log' },
  '/usage-logs/drawing': { section: 'console', module: 'midjourney' },
  '/usage-logs/task': { section: 'console', module: 'task' },
  '/wallet': { section: 'personal', module: 'topup' },
  '/profile': { section: 'personal', module: 'personal' },
  '/channels': { section: 'admin', module: 'channel' },
  '/models': { section: 'admin', module: 'models' },
  '/models/metadata': { section: 'admin', module: 'models' },
  '/users': { section: 'admin', module: 'user' },
  '/redemption-codes': { section: 'admin', module: 'redemption' },
  '/subscriptions': { section: 'admin', module: 'subscription' },
  '/system-settings': { section: 'admin', module: 'setting' },
  '/system-settings/site': { section: 'admin', module: 'setting' },
}

function isModuleEnabled(url: string, userConfig: SidebarModulesUserConfig): boolean {
  const mapping = URL_TO_CONFIG_MAP[url]
  if (!mapping) return true
  if (!userConfig) return true
  const { section, module } = mapping
  const userSection = userConfig[section]
  if (!userSection) return true
  if (userSection.enabled === false) return false
  return userSection[module] !== false
}

function isNavItemVisible(item: NavItem, userConfig: SidebarModulesUserConfig): boolean {
  if ('type' in item && item.type === 'chat-presets') {
    if (!userConfig) return true
    const userChat = userConfig.chat
    if (!userChat) return true
    if (userChat.enabled === false) return false
    return userChat.chat !== false
  }
  if ('url' in item && item.url) {
    const configUrls = item.configUrls ?? [item.url]
    return configUrls.some((url) => isModuleEnabled(url as string, userConfig))
  }
  if ('items' in item && item.items) {
    return item.items.some((subItem) => isModuleEnabled(subItem.url as string, userConfig))
  }
  return true
}

function filterNavItems(items: NavItem[], userConfig: SidebarModulesUserConfig): NavItem[] {
  return items
    .map((item) => {
      if ('items' in item && item.items) {
        const filteredSubItems = item.items.filter((subItem) =>
          isModuleEnabled(subItem.url as string, userConfig)
        )
        return { ...item, items: filteredSubItems }
      }
      return item
    })
    .filter((item) => isNavItemVisible(item, userConfig))
}

export function useSidebarConfig(navGroups: NavGroup[]): NavGroup[] {
  const { auth } = useAuthStore()

  const userConfig = useMemo(() => {
    if (auth?.user?.permissions?.sidebar_settings === false) return null
    const raw = auth?.user?.sidebar_modules
    if (!raw || String(raw).trim() === '') return null
    try {
      const parsed = JSON.parse(String(raw)) as SidebarModulesAdminConfig
      if (!parsed || typeof parsed !== 'object') return null
      return parsed
    } catch {
      return null
    }
  }, [auth?.user?.permissions?.sidebar_settings, auth?.user?.sidebar_modules])

  const filteredNavGroups = useMemo(
    () =>
      navGroups
        .map((group) => ({
          ...group,
          items: filterNavItems(group.items, userConfig),
        }))
        .filter((group) => group.items.length > 0),
    [navGroups, userConfig]
  )

  return filteredNavGroups
}
