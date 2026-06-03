import { type ReactNode, useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ChevronRight } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from '@/components/ui/sidebar'
import { checkIsActive } from '../lib/url-utils'
import {
  type NavCollapsible,
  type NavChatPresets,
  type NavLink,
  type NavGroup as NavGroupProps,
} from '../types'
import { ChatPresetsItem } from './chat-presets-item'

/**
 * 菜单标题翻译 hook。
 * 后端 seed 存储 i18n key（如 menuTitles.dashboard），此处统一调用 t() 解析。
 * 兜底：key 未在 locale 文件中注册时，原样返回 key 字符串。
 */
// eslint-disable-next-line react-refresh/only-export-components
export function useMenuTranslate() {
  const { t } = useTranslation()
  return (key: string) => {
    if (!key) return ''
    const val = t(key.trim())
    // t() 对嵌套 key 返回 object 时取 .title 兜底，否则原样返回
    if (typeof val === 'object' && val !== null) {
      return (val as any).title || key
    }
    return val
  }
}

/**
 * Sidebar navigation group component
 * Renders a group of navigation items, supporting regular links and collapsible submenus
 */
export function NavGroup({ title, items }: NavGroupProps) {
  const { state, isMobile } = useSidebar()
  const href = usePathname()
  const translate = useMenuTranslate()

  return (
    <SidebarGroup className='px-2 py-1'>
      {title && (
        <SidebarGroupLabel className='text-muted-foreground/70 px-2 text-[11px] font-medium tracking-wider uppercase group-data-[collapsible=icon]:opacity-0 transition-opacity duration-200'>
          {translate(title)}
        </SidebarGroupLabel>
      )}
      <SidebarMenu>
        {items.map((item) => {
          const key = `${item.title}-${item.url || item.type}`

          // Special handling: dynamic chat presets list
          if (item.type === 'chat-presets') {
            return <ChatPresetsItem key={key} item={item as NavChatPresets} />
          }

          // If no sub-items, render regular link
          if (!item.items) {
            return (
              <SidebarMenuLink key={key} item={item as NavLink} href={href} />
            )
          }

          // In collapsed state on non-mobile, render dropdown menu
          if (state === 'collapsed' && !isMobile) {
            return (
              <SidebarMenuCollapsedDropdown
                key={key}
                item={item as NavCollapsible}
                href={href}
              />
            )
          }

          // Render collapsible menu
          return (
            <SidebarMenuCollapsible
              key={key}
              item={item as NavCollapsible}
              href={href}
            />
          )
        })}
      </SidebarMenu>
    </SidebarGroup>
  )
}

/**
 * Recursively flatten a collapsible's items into leaf links. Used by the
 * collapsed-rail dropdown, which renders a flat list and cannot nest.
 */
function flattenNavLinks(items: (NavLink | NavCollapsible)[]): NavLink[] {
  return items.flatMap((it) =>
    'items' in it && Array.isArray(it.items)
      ? flattenNavLinks(it.items)
      : [it as NavLink]
  )
}

/**
 * Navigation badge component
 */
function NavBadge({ children }: { children: ReactNode }) {
  return <Badge className='shrink-0 px-1 py-0 text-xs group-data-[collapsible=icon]:hidden'>{children}</Badge>
}

/**
 * Sidebar menu link item
 */
function SidebarMenuLink({ item, href }: { item: NavLink; href: string }) {
  const { setOpenMobile } = useSidebar()
  const translate = useMenuTranslate()

  const linkProps = item.external
    ? { href: item.url, target: '_blank', rel: 'noopener noreferrer' }
    : { href: item.url }

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={checkIsActive(href, item)}
        tooltip={translate(item.title)}
        render={
          item.external ? (
            <a {...linkProps} onClick={() => setOpenMobile(false)} />
          ) : (
            <Link {...linkProps} onClick={() => setOpenMobile(false)} />
          )
        }
      >
        {item.icon ? (
          <item.icon className='shrink-0' />
        ) : (
          <span className='size-4 flex items-center justify-center shrink-0 group-data-[collapsible=icon]:flex hidden'>
            <span className='size-1.5 rounded-full bg-current opacity-70' />
          </span>
        )}
        <span className='min-w-0 flex-1 truncate group-data-[collapsible=icon]:hidden'>{translate(item.title)}</span>
        {item.badge && <NavBadge>{item.badge}</NavBadge>}
      </SidebarMenuButton>
    </SidebarMenuItem>
  )
}

/**
 * Sidebar collapsible menu item
 */
function SidebarMenuCollapsible({
  item,
  href,
}: {
  item: NavCollapsible
  href: string
}) {
  const translate = useMenuTranslate()
  // 检查当前路径是否匹配子菜单项
  const isSubItemActive = checkIsActive(href, item)
  // 使用受控状态，初始值基于当前路径是否匹配
  const [isOpen, setIsOpen] = useState(() => isSubItemActive)

  // 当路径变化时，如果匹配子菜单项，自动展开父级菜单
  useEffect(() => {
    if (isSubItemActive) {
      setIsOpen(true)
    }
  }, [isSubItemActive])

  return (
    <Collapsible
      open={isOpen}
      onOpenChange={setIsOpen}
      className='group/collapsible'
      render={<SidebarMenuItem />}
    >
      <CollapsibleTrigger
        className='group/collapsible-trigger'
        render={<SidebarMenuButton tooltip={translate(item.title)} />}
      >
        {item.icon ? (
          <item.icon className='shrink-0' />
        ) : (
          <span className='size-4 flex items-center justify-center shrink-0 group-data-[collapsible=icon]:flex hidden'>
            <span className='size-1.5 rounded-full bg-current opacity-70' />
          </span>
        )}
        <span className='min-w-0 flex-1 truncate group-data-[collapsible=icon]:hidden'>{translate(item.title)}</span>
        {item.badge && <NavBadge>{item.badge}</NavBadge>}
        <ChevronRight className='ms-auto size-4 shrink-0 transition-transform duration-200 group-data-[panel-open]/collapsible-trigger:rotate-90 group-data-[collapsible=icon]:hidden' />
      </CollapsibleTrigger>
      <CollapsibleContent className='CollapsibleContent'>
        <SidebarMenuSub>
          {item.items.map((subItem) => (
            <SidebarMenuSubNode
              key={subItem.title}
              item={subItem}
              href={href}
            />
          ))}
        </SidebarMenuSub>
      </CollapsibleContent>
    </Collapsible>
  )
}

/**
 * Renders a single node inside a collapsible sub-menu. Leaf links render as
 * sub-buttons; nodes that themselves carry children render as a nested
 * collapsible, enabling 3+ level deep menus.
 */
function SidebarMenuSubNode({
  item,
  href,
}: {
  item: NavLink | NavCollapsible
  href: string
}) {
  const { setOpenMobile } = useSidebar()
  const translate = useMenuTranslate()
  const isNested = 'items' in item && Array.isArray(item.items)

  const isSubItemActive = checkIsActive(href, item)
  const [isOpen, setIsOpen] = useState(() => isSubItemActive)
  useEffect(() => {
    if (isSubItemActive) setIsOpen(true)
  }, [isSubItemActive])

  if (isNested) {
    const collapsible = item as NavCollapsible
    return (
      <Collapsible
        open={isOpen}
        onOpenChange={setIsOpen}
        className='group/subcollapsible'
        render={<SidebarMenuSubItem />}
      >
        <CollapsibleTrigger
          className='group/subcollapsible-trigger'
          render={<SidebarMenuSubButton />}
        >
          {collapsible.icon && <collapsible.icon className='shrink-0' />}
          <span className='min-w-0 flex-1 truncate group-data-[collapsible=icon]:hidden'>{translate(collapsible.title)}</span>
          {collapsible.badge && <NavBadge>{collapsible.badge}</NavBadge>}
          <ChevronRight className='ms-auto size-4 shrink-0 transition-transform duration-200 group-data-[panel-open]/subcollapsible-trigger:rotate-90 group-data-[collapsible=icon]:hidden' />
        </CollapsibleTrigger>
        <CollapsibleContent className='CollapsibleContent'>
          <SidebarMenuSub>
            {collapsible.items.map((child) => (
              <SidebarMenuSubNode key={child.title} item={child} href={href} />
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </Collapsible>
    )
  }

  const leaf = item as NavLink
  return (
    <SidebarMenuSubItem>
      <SidebarMenuSubButton
        isActive={checkIsActive(href, leaf)}
        render={
          leaf.external ? (
            <a
              href={leaf.url}
              target='_blank'
              rel='noopener noreferrer'
              onClick={() => setOpenMobile(false)}
            />
          ) : (
            <Link href={leaf.url} onClick={() => setOpenMobile(false)} />
          )
        }
      >
        {leaf.icon && <leaf.icon className='shrink-0' />}
        <span className='min-w-0 flex-1 truncate group-data-[collapsible=icon]:hidden'>{translate(leaf.title)}</span>
        {leaf.badge && <NavBadge>{leaf.badge}</NavBadge>}
      </SidebarMenuSubButton>
    </SidebarMenuSubItem>
  )
}

/**
 * Sidebar dropdown menu item when collapsed
 */
function SidebarMenuCollapsedDropdown({
  item,
  href,
}: {
  item: NavCollapsible
  href: string
}) {
  const translate = useMenuTranslate()
  return (
    <SidebarMenuItem>
      <DropdownMenu>
        <DropdownMenuTrigger
          className='group/dropdown-trigger'
          render={
            <SidebarMenuButton
              tooltip={translate(item.title)}
              isActive={checkIsActive(href, item)}
            />
          }
        >
          {item.icon ? (
            <item.icon className='shrink-0' />
          ) : (
            <span className='size-4 flex items-center justify-center shrink-0 group-data-[collapsible=icon]:flex hidden'>
              <span className='size-1.5 rounded-full bg-current opacity-70' />
            </span>
          )}
          <span className='min-w-0 flex-1 truncate group-data-[collapsible=icon]:hidden'>{translate(item.title)}</span>
          {item.badge && <NavBadge>{item.badge}</NavBadge>}
          <ChevronRight className='ms-auto size-4 shrink-0 transition-transform duration-200 group-data-[popup-open]/dropdown-trigger:rotate-90 group-data-[collapsible=icon]:hidden' />
        </DropdownMenuTrigger>
        <DropdownMenuContent side='right' align='start' sideOffset={4}>
          <DropdownMenuGroup>
            <DropdownMenuLabel>
              {translate(item.title)} {item.badge ? `(${item.badge})` : ''}
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {flattenNavLinks(item.items).map((sub) => (
              <DropdownMenuItem
                key={`${sub.title}-${sub.url}`}
                render={
                  sub.external ? (
                    <a
                      href={sub.url}
                      target='_blank'
                      rel='noopener noreferrer'
                      className={`${checkIsActive(href, sub) ? 'bg-secondary' : ''}`}
                    />
                  ) : (
                    <Link
                      href={sub.url}
                      className={`${checkIsActive(href, sub) ? 'bg-secondary' : ''}`}
                    />
                  )
                }
              >
                {sub.icon && <sub.icon />}
                <span className='max-w-52 text-wrap'>{translate(sub.title)}</span>
                {sub.badge && (
                  <span className='ms-auto text-xs'>{sub.badge}</span>
                )}
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </SidebarMenuItem>
  )
}
