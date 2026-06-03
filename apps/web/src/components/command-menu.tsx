import React from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { ArrowRight, ChevronRight, Laptop, Moon, Sun } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useSearch } from '@/context/search-provider'
import { useTheme } from '@/context/theme-provider'
import { useSidebarData } from '@/hooks/use-sidebar-data'
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command'
import { getNavGroupsForPath } from './layout/lib/sidebar-view-registry'
import { ScrollArea } from './ui/scroll-area'
import type { NavItem } from './layout/types'

// 将一个（可能多级嵌套的）导航项递归展开为所有可跳转叶子，crumb 记录层级路径
function flattenLeaves(
  item: NavItem,
  prefix = ''
): { url: string; crumb: string }[] {
  if ('url' in item && item.url) {
    const crumb = prefix ? `${prefix} / ${item.title}` : item.title
    return [{ url: item.url, crumb }]
  }
  if ('items' in item && item.items) {
    const next = prefix ? `${prefix} / ${item.title}` : item.title
    return item.items.flatMap((child) => flattenLeaves(child, next))
  }
  return []
}

export function CommandMenu() {
  const { t } = useTranslation()
  const router = useRouter()
  const { setTheme } = useTheme()
  const { open, setOpen } = useSearch()
  const pathname = usePathname()
  const sidebarData = useSidebarData()

  // Use the active nested sidebar view's nav groups when one matches
  // the current URL; otherwise fall back to the root navigation.
  const navGroups = getNavGroupsForPath(pathname, t) ?? sidebarData.navGroups

  const runCommand = React.useCallback(
    (command: () => unknown) => {
      setOpen(false)
      command()
    },
    [setOpen]
  )

  return (
    <CommandDialog modal open={open} onOpenChange={setOpen}>
      <Command>
        <CommandInput placeholder={t('common.inputs.typeCommandOrSearch')} />
        <CommandList>
          <ScrollArea className='h-72 pe-1'>
            <CommandEmpty>{t('common.status.noResultsFound')}</CommandEmpty>
            {navGroups.map((group) => (
              <CommandGroup key={group.id || group.title} heading={group.title}>
                {group.items.flatMap((navItem, i) => {
                  if (navItem.url)
                    return (
                      <CommandItem
                        key={`${navItem.url}-${i}`}
                        value={navItem.title}
                        onSelect={() => {
                          runCommand(() => router.push(navItem.url as string))
                        }}
                      >
                        <div className='flex size-4 items-center justify-center'>
                          <ArrowRight className='text-muted-foreground/80 size-2' />
                        </div>
                        {navItem.title}
                      </CommandItem>
                    )

                  // 递归展开多级目录下的所有可跳转叶子页面
                  return flattenLeaves(navItem).map((leaf, j) => (
                    <CommandItem
                      key={`${navItem.title}-${leaf.url}-${i}-${j}`}
                      value={`${navItem.title}-${leaf.crumb}`}
                      onSelect={() => {
                        runCommand(() => router.push(leaf.url))
                      }}
                    >
                      <div className='flex size-4 items-center justify-center'>
                        <ArrowRight className='text-muted-foreground/80 size-2' />
                      </div>
                      {navItem.title} <ChevronRight /> {leaf.crumb}
                    </CommandItem>
                  ))
                })}
              </CommandGroup>
            ))}
            <CommandSeparator />
            <CommandGroup heading='Theme'>
              <CommandItem onSelect={() => runCommand(() => setTheme('light'))}>
                <Sun /> <span>{t('common.settings.light')}</span>
              </CommandItem>
              <CommandItem onSelect={() => runCommand(() => setTheme('dark'))}>
                <Moon className='scale-90' />
                <span>{t('common.settings.dark')}</span>
              </CommandItem>
              <CommandItem
                onSelect={() => runCommand(() => setTheme('system'))}
              >
                <Laptop />
                <span>{t('common.settings.system')}</span>
              </CommandItem>
            </CommandGroup>
          </ScrollArea>
        </CommandList>
      </Command>
    </CommandDialog>
  )
}
