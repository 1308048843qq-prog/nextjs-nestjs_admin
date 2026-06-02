import Link from 'next/link'
import { useState, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
import { useSystemConfig } from '@/hooks/use-system-config'
import { DEFAULT_SYSTEM_VERSION } from '@/lib/constants'
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar'

type SystemBrandProps = {
  defaultName?: string
  defaultVersion?: string
  /**
   * Visual layout:
   * - 'sidebar': stacked card style (used inside the sidebar header).
   * - 'inline': compact horizontal pill (used inside the top app bar).
   */
  variant?: 'sidebar' | 'inline'
}

/**
 * System brand component
 * Displays current system logo + name.
 * - inline: compact pill in the top app bar; clicking navigates to home (/)
 * - sidebar: stacked card in the sidebar header (display only)
 */
export function SystemBrand(props: SystemBrandProps) {
  const { t } = useTranslation()
  const { logo, systemName, systemVersion } = useSystemConfig()
  const [logoError, setLogoError] = useState(false)

  useEffect(() => {
    setLogoError(false)
  }, [logo])

  const variant = props.variant ?? 'sidebar'
  const name = String(systemName || props.defaultName || 'alanbulan-admin')
  const version = String(props.defaultVersion || systemVersion || DEFAULT_SYSTEM_VERSION)

  const isFallback = !logo || logoError
  const firstChar = name.charAt(0).toUpperCase()

  const renderLogo = (roundedClass: string) => {
    if (isFallback) {
      return (
        <div
          className={cn(
            'bg-primary text-primary-foreground flex size-full items-center justify-center font-bold select-none',
            'bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 text-[11px]',
            roundedClass
          )}
        >
          {firstChar}
        </div>
      )
    }
    return (
      <img
        src={logo}
        alt={t('common.labels.logo')}
        onError={() => setLogoError(true)}
        className={cn('size-full object-cover', roundedClass)}
      />
    )
  }

  if (variant === 'inline') {
    return (
      <Link
        href='/'
        aria-label={t('common.actions.goToHome')}
        className={cn(
          'text-foreground inline-flex h-7 items-center gap-1.5 rounded-md px-1.5 text-sm font-medium transition-colors outline-none select-none',
          'hover:bg-accent focus-visible:ring-ring/40 focus-visible:ring-2'
        )}
      >
        <div className='flex size-5 items-center justify-center overflow-hidden rounded-md'>
          {renderLogo('rounded-md')}
        </div>
        <span className='max-w-[12rem] truncate'>{name}</span>
      </Link>
    )
  }

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          size='lg'
          className='hover:text-sidebar-foreground active:text-sidebar-foreground cursor-default hover:bg-transparent active:bg-transparent'
          render={<div />}
        >
          <div className='flex aspect-square size-8 items-center justify-center overflow-hidden rounded-lg'>
            {renderLogo('rounded-lg')}
          </div>
          <div className='grid flex-1 text-start text-sm leading-tight group-data-[collapsible=icon]:hidden'>
            <span className='truncate font-semibold'>{name}</span>
            <span className='truncate text-xs'>{version}</span>
          </div>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
