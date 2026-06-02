import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import type { AuthUser } from '@/stores/auth-store'
import { getRoleLabel } from '@/lib/roles'
import { ROLE } from '@/lib/roles'

export function useUserDisplay(user: AuthUser | null | undefined, roles?: string[]) {
  const { t } = useTranslation()
  return useMemo(() => {
    if (!user) {
      return {
        displayName: t('common.labels.user'),
        secondaryText: '',
        initials: 'U',
        roleLabel: '',
      }
    }

    const displayName = user.nickname || user.username || t('common.labels.user')

    const secondaryText = (() => {
      if (user.email) return user.email
      if (user.deptName) return user.deptName
      if (user.username) return user.username
      return ''
    })()

    const initials = displayName
      .split(' ')
      .map((n: string) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)

    const roleValue = roles?.includes('super_admin')
      ? ROLE.SUPER_ADMIN
      : roles?.includes('admin')
        ? ROLE.ADMIN
        : ROLE.USER
    const roleLabel = getRoleLabel(roleValue)

    return {
      displayName,
      secondaryText,
      initials,
      roleLabel,
    }
  }, [user, roles, t])
}
