import { useAuthStore } from '@/stores/auth-store'

export function useIsAdmin(): boolean {
  const roles = useAuthStore((state) => state.auth.roles)
  return roles.includes('admin') || roles.includes('super_admin')
}
