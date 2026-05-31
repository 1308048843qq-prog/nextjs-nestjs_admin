import { create } from 'zustand'

export interface MenuTreeNode {
  id: number
  parentId: number | null
  name: string
  title: string
  type: number // 1=directory, 2=menu, 3=button
  path: string | null
  component: string | null
  permission: string | null
  icon: string | null
  sort: number
  visible: number
  status: number
  isFrame: number
  children?: MenuTreeNode[]
}

export interface AuthUser {
  id: number
  username: string
  nickname?: string
  display_name?: string
  email?: string
  avatar?: string
  role: number
  status?: number
  group?: string
  sidebar_modules?: string
  permissions?: {
    sidebar_settings?: boolean
    sidebar_modules?: Record<string, unknown>
  }
  github_id?: string
  oidc_id?: string
  wechat_id?: string
  telegram_id?: string
  linux_do_id?: string
  quota?: number
  used_quota?: number
  request_count?: number
  aff_code?: string
  aff_count?: number
  aff_quota?: number
  aff_history_quota?: number
  inviter_id?: number
  setting?: Record<string, unknown> | string
  stripe_customer?: string
}

interface AuthState {
  auth: {
    user: AuthUser | null
    token: string | null
    menus: MenuTreeNode[]
    permissions: string[]
    roles: string[]
    setAuth: (payload: {
      user: AuthUser
      token: string
      menus: MenuTreeNode[]
      permissions: string[]
      roles: string[]
    }) => void
    setUser: (user: AuthUser | null) => void
    setMenus: (menus: MenuTreeNode[]) => void
    reset: () => void
  }
}

export const useAuthStore = create<AuthState>()((set) => {
  // Restore from localStorage
  const initUser = (() => {
    try {
      if (typeof window !== 'undefined') {
        const saved = window.localStorage.getItem('user')
        return saved ? JSON.parse(saved) : null
      }
    } catch {
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem('user')
      }
    }
    return null
  })()

  const initToken = (() => {
    try {
      if (typeof window !== 'undefined') {
        return window.localStorage.getItem('token')
      }
    } catch {
      /* empty */
    }
    return null
  })()

  const initMenus = (() => {
    try {
      if (typeof window !== 'undefined') {
        const saved = window.localStorage.getItem('menus')
        return saved ? JSON.parse(saved) : []
      }
    } catch {
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem('menus')
      }
    }
    return []
  })()

  const initPermissions = (() => {
    try {
      if (typeof window !== 'undefined') {
        const saved = window.localStorage.getItem('permissions')
        return saved ? JSON.parse(saved) : []
      }
    } catch {
      /* empty */
    }
    return []
  })()

  const initRoles = (() => {
    try {
      if (typeof window !== 'undefined') {
        const saved = window.localStorage.getItem('roles')
        return saved ? JSON.parse(saved) : []
      }
    } catch {
      /* empty */
    }
    return []
  })()

  return {
    auth: {
      user: initUser,
      token: initToken,
      menus: initMenus,
      permissions: initPermissions,
      roles: initRoles,
      setAuth: ({ user, token, menus, permissions, roles }) =>
        set((state) => {
          if (typeof window !== 'undefined') {
            window.localStorage.setItem('user', JSON.stringify(user))
            window.localStorage.setItem('token', token)
            window.localStorage.setItem('uid', String(user.id))
            window.localStorage.setItem('menus', JSON.stringify(menus))
            window.localStorage.setItem(
              'permissions',
              JSON.stringify(permissions)
            )
            window.localStorage.setItem('roles', JSON.stringify(roles))
          }
          return {
            ...state,
            auth: { ...state.auth, user, token, menus, permissions, roles },
          }
        }),
      setUser: (user) =>
        set((state) => {
          if (typeof window !== 'undefined') {
            if (user) {
              window.localStorage.setItem('user', JSON.stringify(user))
            } else {
              window.localStorage.removeItem('user')
            }
          }
          return { ...state, auth: { ...state.auth, user } }
        }),
      setMenus: (menus) =>
        set((state) => {
          if (typeof window !== 'undefined') {
            window.localStorage.setItem('menus', JSON.stringify(menus))
          }
          return { ...state, auth: { ...state.auth, menus } }
        }),
      reset: () =>
        set((state) => {
          if (typeof window !== 'undefined') {
            window.localStorage.removeItem('user')
            window.localStorage.removeItem('token')
            window.localStorage.removeItem('uid')
            window.localStorage.removeItem('menus')
            window.localStorage.removeItem('permissions')
            window.localStorage.removeItem('roles')
            window.localStorage.removeItem('tenantId')
          }
          return {
            ...state,
            auth: {
              ...state.auth,
              user: null,
              token: null,
              menus: [],
              permissions: [],
              roles: [],
            },
          }
        }),
    },
  }
})
