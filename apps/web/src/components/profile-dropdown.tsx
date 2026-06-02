import { useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { User, LogOut, Settings } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAuthStore, type MenuTreeNode } from '@/stores/auth-store'
import { getUserAvatarFallback, getUserAvatarStyle } from '@/lib/avatar'
import { ROLE } from '@/lib/roles'
import useDialogState from '@/hooks/use-dialog'
import { useUserDisplay } from '@/hooks/use-user-display'
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { SignOutDialog } from '@/components/sign-out-dialog'

const avatarFallbackClassName = 'font-semibold text-white'

function collectPaths(menus: MenuTreeNode[], out: Set<string>) {
  for (const m of menus) {
    if (m.path && m.path !== '#') out.add(m.path)
    if (m.children) collectPaths(m.children, out)
  }
}

export function ProfileDropdown() {
  const { t } = useTranslation()
  const router = useRouter()
  const [open, setOpen] = useDialogState()
  const user = useAuthStore((state) => state.auth.user)
  const menus = useAuthStore((state) => state.auth.menus)
  const roles = useAuthStore((state) => state.auth.roles)
  const { displayName, roleLabel } = useUserDisplay(user)
  const isSuperAdmin = user?.role === ROLE.SUPER_ADMIN || roles.includes('super_admin')

  const allowedPaths = useMemo(() => {
    const s = new Set<string>()
    collectPaths(menus, s)
    return s
  }, [menus])

  const systemConfigPath = useMemo(() => {
    if (isSuperAdmin) return '/system/config'
    if (allowedPaths.has('/system/config')) return '/system/config'
    
    for (const p of Array.from(allowedPaths)) {
      if (p.startsWith('/system/')) {
        return p
      }
    }
    return null
  }, [allowedPaths, isSuperAdmin])

  const avatarName = user?.username || displayName
  const avatarFallback = getUserAvatarFallback(avatarName)
  const avatarFallbackStyle = useMemo(
    () => getUserAvatarStyle(avatarName),
    [avatarName]
  )

  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger
          render={<Button variant='ghost' className='relative size-6 p-0' />}
        >
          <Avatar className='size-6'>
            {user?.avatar && <AvatarImage src={user.avatar} alt={avatarName} />}
            <AvatarFallback
              className={`${avatarFallbackClassName} text-[11px]`}
              style={avatarFallbackStyle}
            >
              {avatarFallback}
            </AvatarFallback>
          </Avatar>
        </DropdownMenuTrigger>
        <DropdownMenuContent align='end' sideOffset={8} className='w-56'>
          <div className='flex items-center gap-2 px-1.5 py-1.5'>
            <Avatar className='size-8'>
              {user?.avatar && <AvatarImage src={user.avatar} alt={avatarName} />}
              <AvatarFallback
                className={`${avatarFallbackClassName} text-xs`}
                style={avatarFallbackStyle}
              >
                {avatarFallback}
              </AvatarFallback>
            </Avatar>
            <div className='flex flex-1 flex-col gap-0.5 overflow-hidden'>
              <p className='text-foreground truncate text-sm font-medium'>
                {displayName}
              </p>
              <div className='flex items-center gap-1.5'>
                <span className='text-muted-foreground text-xs'>
                  {roleLabel}
                </span>
                {user?.group && (
                  <>
                    <span className='text-muted-foreground text-xs'>·</span>
                    <span className='text-muted-foreground truncate text-xs'>
                      {String(user.group)}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <DropdownMenuSeparator />

          <DropdownMenuItem onClick={() => router.push('/profile')}>
            <User className='size-4' />
            {t('common.labels.profile')}
          </DropdownMenuItem>

          {systemConfigPath && (
            <DropdownMenuItem
              onClick={() => router.push(systemConfigPath)}
            >
              <Settings className='size-4' />
              {t('common.settings.systemSettings')}
            </DropdownMenuItem>
          )}

          <DropdownMenuSeparator />

          <DropdownMenuItem variant='destructive' onClick={() => setOpen(true)}>
            <LogOut className='size-4' />
            {t('common.auth.signOut')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <SignOutDialog open={!!open} onOpenChange={setOpen} />
    </>
  )
}

