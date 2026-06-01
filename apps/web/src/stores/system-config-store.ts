import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DEFAULT_SYSTEM_NAME, DEFAULT_LOGO, DEFAULT_SYSTEM_VERSION } from '@/lib/constants'

/** 水印配置（来自系统设置组，经 /sys/config/public 下发）。 */
export interface WatermarkConfig {
  enabled: boolean
  /** username | username_time | sitename | custom */
  type: string
  opacity: number
  customText: string
}

/** 登录策略（公开子集，供登录页条件渲染验证码/记住我）。 */
export interface LoginConfig {
  captchaEnabled: boolean
  captchaType: string
  rememberMe: boolean
}

/** 注册策略（公开子集，供注册页分支）。 */
export interface RegisterConfig {
  enabled: boolean
  verifyEmail: boolean
  verifyPhone: boolean
  needAudit: boolean
}

export interface SystemConfig {
  systemName: string
  logo: string
  systemVersion?: string
  footerHtml?: string
  siteDescription?: string
  icp?: string
  copyright?: string
  noticeText?: string
  watermark: WatermarkConfig
  login: LoginConfig
  register: RegisterConfig
}

export const DEFAULT_WATERMARK_CONFIG: WatermarkConfig = {
  enabled: false,
  type: 'username',
  opacity: 0.08,
  customText: '',
}

export const DEFAULT_LOGIN_CONFIG: LoginConfig = {
  captchaEnabled: false,
  captchaType: 'image',
  rememberMe: true,
}

export const DEFAULT_REGISTER_CONFIG: RegisterConfig = {
  enabled: false,
  verifyEmail: false,
  verifyPhone: false,
  needAudit: true,
}

interface SystemConfigState {
  config: SystemConfig
  loading: boolean
  loadedLogoUrl: string
  setConfig: (config: Partial<SystemConfig>) => void
  setLoadedLogoUrl: (url: string) => void
  setLoading: (loading: boolean) => void
}

/**
 * System configuration store with automatic persistence
 * Manages system name, logo, footer HTML and loading states
 */
export const useSystemConfigStore = create<SystemConfigState>()(
  persist(
    (set) => ({
      config: {
        systemName: DEFAULT_SYSTEM_NAME,
        logo: DEFAULT_LOGO,
        systemVersion: DEFAULT_SYSTEM_VERSION,
        watermark: { ...DEFAULT_WATERMARK_CONFIG },
        login: { ...DEFAULT_LOGIN_CONFIG },
        register: { ...DEFAULT_REGISTER_CONFIG },
      },
      loading: true,
      loadedLogoUrl: DEFAULT_LOGO,
      setConfig: (newConfig) =>
        set((state) => ({
          config: {
            ...state.config,
            ...newConfig,
            watermark: {
              ...state.config.watermark,
              ...(newConfig.watermark ?? {}),
            },
            login: {
              ...state.config.login,
              ...(newConfig.login ?? {}),
            },
            register: {
              ...state.config.register,
              ...(newConfig.register ?? {}),
            },
          },
        })),
      setLoadedLogoUrl: (url) => set({ loadedLogoUrl: url }),
      setLoading: (loading) => set({ loading }),
    }),
    {
      name: 'system-config-storage',
      partialize: (state) => ({
        config: state.config,
        loadedLogoUrl: state.loadedLogoUrl,
      }),
      // 旧持久化数据可能缺少 watermark/login/register 字段；深合并保证嵌套对象恒存在。
      merge: (persisted, current) => {
        const p = (persisted as Partial<SystemConfigState> | null) ?? {}
        const pc: Partial<SystemConfig> = p.config ?? {}
        return {
          ...current,
          ...p,
          config: {
            ...current.config,
            ...pc,
            watermark: { ...current.config.watermark, ...(pc.watermark ?? {}) },
            login: { ...current.config.login, ...(pc.login ?? {}) },
            register: { ...current.config.register, ...(pc.register ?? {}) },
          },
        }
      },
      onRehydrateStorage: () => (_state, error) => {
        if (!error && _state?.config?.systemName && typeof document !== 'undefined') {
          document.title = _state.config.systemName
        }
      },
    }
  )
)

// Selector helpers for convenience
export const getSystemName = () =>
  useSystemConfigStore.getState().config.systemName

export const getLogo = () => useSystemConfigStore.getState().config.logo

export const getFooterHtml = () =>
  useSystemConfigStore.getState().config.footerHtml
