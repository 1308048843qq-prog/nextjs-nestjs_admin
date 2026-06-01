import { getCookie } from '@/lib/cookies'
import { cn } from '@/lib/utils'
import { LayoutProvider } from '@/context/layout-provider'
import { SearchProvider } from '@/context/search-provider'
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar'
import { AnimatedOutlet } from '@/components/page-transition'
import { SkipToMain } from '@/components/skip-to-main'
import { AppHeader } from './app-header'
import { AppSidebar } from './app-sidebar'
import { Footer } from './footer'
import { WatermarkOverlay } from './watermark-overlay'

type AuthenticatedLayoutProps = {
  children?: React.ReactNode
}

export function AuthenticatedLayout(props: AuthenticatedLayoutProps) {
  const defaultOpen = getCookie('sidebar_state') !== 'false'

  return (
    <LayoutProvider>
      <SearchProvider>
        <SidebarProvider defaultOpen={defaultOpen}>
          <SkipToMain />
          <AppSidebar />
          <SidebarInset
            className={cn(
              '@container/content',
              'flex flex-col h-svh min-h-0 overflow-hidden',
              'peer-data-[variant=inset]:h-[calc(100svh-(var(--spacing)*4))]'
            )}
          >
            <AppHeader />
            <div className='flex-1 min-h-0 overflow-auto'>
              {props.children ?? <AnimatedOutlet>{props.children}</AnimatedOutlet>}
            </div>
            <Footer compact className='shrink-0' />
          </SidebarInset>
          {/* 全屏水印层：由系统设置组配置驱动，覆盖在内容之上但不拦截交互 */}
          <WatermarkOverlay />
        </SidebarProvider>
      </SearchProvider>
    </LayoutProvider>
  )
}
