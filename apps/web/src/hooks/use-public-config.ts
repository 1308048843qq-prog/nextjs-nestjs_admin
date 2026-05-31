import { useQuery } from '@tanstack/react-query'
import { sysConfigApi } from '@/lib/api'
import {
  useSystemConfigStore,
  type SystemConfig,
} from '@/stores/system-config-store'

/** 公开配置结构（与后端 PublicConfig 对齐，严格无密文）。 */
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
    siteDescription: s.siteDescription,
    icp: s.icp,
    copyright: s.copyright,
    noticeText: s.notice,
  }
  if (s.siteName) patch.systemName = s.siteName
  if (s.logo) patch.logo = s.logo
  if (typeof s.footerHtml === 'string') patch.footerHtml = s.footerHtml
  useSystemConfigStore.getState().setConfig(patch)
}

/**
 * 拉取公开配置并同步到 system-config-store。
 * 供登录/注册页（品牌、验证码开关）与认证区水印消费；无需登录即可访问。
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
          // eslint-disable-next-line no-console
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
