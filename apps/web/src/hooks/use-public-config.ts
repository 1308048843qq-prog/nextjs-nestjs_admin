import { useQuery } from '@tanstack/react-query'
import { sysConfigApi } from '@/lib/api'
import {
  useSystemConfigStore,
  type SystemConfig,
} from '@/stores/system-config-store'
import { applyFaviconToDom } from '@/lib/dom-utils'

export interface PublicConfig {
  system: {
    siteName: string
    siteDescription: string
    logo: string
    watermarkEnabled: boolean
    watermarkType: string
    watermarkOpacity: number
    watermarkCustomText: string
    notice: string
    footerHtml: string
    icp: string
    copyright: string
    version: string
  }
  login: {
    captchaEnabled: boolean
    captchaType: string
    rememberMe: boolean
  }
  register: {
    enabled: boolean
    verifyEmail: boolean
    verifyPhone: boolean
    needAudit: boolean
  }
  password: {
    minLength: number
    maxLength: number
    requireUppercase: boolean
    requireLowercase: boolean
    requireNumber: boolean
    requireSpecial: boolean
  }
  security: {
    encryptEnabled: boolean
    disableDevtool: boolean
  }
}

function syncToStore(cfg: PublicConfig) {
  const s = cfg.system
  const patch: Partial<SystemConfig> = {
    systemName: s.siteName || '',
    logo: s.logo || '',
    systemVersion: s.version || '',
    siteDescription: s.siteDescription,
    icp: s.icp,
    copyright: s.copyright,
    noticeText: s.notice,
    footerHtml: typeof s.footerHtml === 'string' ? s.footerHtml : undefined,
    watermark: {
      enabled: !!s.watermarkEnabled,
      type: s.watermarkType || 'username',
      opacity:
        typeof s.watermarkOpacity === 'number' ? s.watermarkOpacity : 0.08,
      customText: s.watermarkCustomText || '',
    },
    login: {
      captchaEnabled: !!cfg.login?.captchaEnabled,
      captchaType: cfg.login?.captchaType || 'image',
      rememberMe: cfg.login?.rememberMe !== false,
    },
    register: {
      enabled: !!cfg.register?.enabled,
      verifyEmail: !!cfg.register?.verifyEmail,
      verifyPhone: !!cfg.register?.verifyPhone,
      needAudit: cfg.register?.needAudit !== false,
    },
  }
  useSystemConfigStore.getState().setConfig(patch)
  useSystemConfigStore.getState().setLoading(false)

  if (s.logo) {
    applyFaviconToDom(s.logo)
  }

  if (s.siteName && typeof document !== 'undefined') {
    document.title = s.siteName
  }
}

/**
 * Single source of truth for public system config.
 * Fetches /api/sys/config/public and syncs to system-config-store.
 *
 * Call this once in the root layout (providers.tsx) and in any
 * page that needs config before authentication (e.g. sign-in).
 */
export function usePublicConfig() {
  const query = useQuery({
    queryKey: ['public-config'],
    queryFn: async () => {
      const cfg = (await sysConfigApi.getPublic()) as PublicConfig
      try {
        if (cfg?.system) syncToStore(cfg)
      } catch (err) {
        if (process.env.NODE_ENV === 'development') {
          console.warn('[usePublicConfig] sync to store failed', err)
        }
      }
      return cfg
    },
    staleTime: 5 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    retry: 1,
  })

  return { publicConfig: query.data ?? null, loading: query.isLoading }
}
