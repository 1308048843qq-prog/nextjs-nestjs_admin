import axios, { type AxiosRequestConfig } from 'axios'
import { t } from 'i18next'
import { toast } from 'sonner'
import { useAuthStore } from '@/stores/auth-store'
import { decryptAesResponse, resetCryptoSession } from '@/lib/crypto'

declare module 'axios' {
  export interface AxiosRequestConfig {
    skipBusinessError?: boolean
    skipErrorHandler?: boolean
    disableDuplicate?: boolean
  }
}

export type ApiRequestConfig = AxiosRequestConfig

// Base URL: empty string for same-origin API requests
const baseURL = ''

// Create axios instance with default config
export const api = axios.create({
  baseURL,
  headers: {
    'Cache-Control': 'no-store', // Prevent caching
  },
})

// Request Deduplication
const inFlightGet = new Map<string, Promise<unknown>>()
const originalGet = api.get.bind(api)

api.get = ((url: string, config: ApiRequestConfig = {}) => {
  const disableDuplicate = config.disableDuplicate
  if (disableDuplicate) return originalGet(url, config)

  const params = config.params ? JSON.stringify(config.params) : '{}'
  const key = `${url}?${params}`

  if (inFlightGet.has(key)) return inFlightGet.get(key)!

  const req = originalGet(url, config).finally(() => inFlightGet.delete(key))
  inFlightGet.set(key, req)
  return req
}) as typeof api.get

// Response Interceptor
api.interceptors.response.use(
  async (response) => {
    if (
      response?.data &&
      typeof response.data === 'object' &&
      'success' in response.data &&
      'data' in response.data &&
      typeof response.data.data === 'string' &&
      response.data.data.includes('.')
    ) {
      try {
        const decrypted = await decryptAesResponse(response.data.data)
        if (decrypted !== response.data.data) {
          try {
            response.data.data = JSON.parse(decrypted)
          } catch {
            response.data.data = decrypted
          }
        }
      } catch {
        // decryption failed, keep original
      }
    }

    const skipBusiness = response.config.skipBusinessError
    if (
      !skipBusiness &&
      response &&
      response.data &&
      typeof response.data.success === 'boolean'
    ) {
      if (!response.data.success) {
        const msg = response.data.message || t('Request failed')
        toast.error(msg)
      }
    }
    return response
  },
  (error) => {
    const skip = error?.config?.skipErrorHandler
    const status = error?.response?.status

    if (status === 401) {
      try {
        if (typeof window !== 'undefined') {
          window.localStorage.removeItem('token')
        }
        resetCryptoSession()
        useAuthStore.getState().auth.reset()
      } catch {
        /* empty */
      }

      if (!skip) {
        toast.error(t('Session expired!'))
      }
    } else if (!skip) {
      const rawMsg = error?.response?.data?.message || error?.message || t('Request failed')
      const msg = Array.isArray(rawMsg) ? rawMsg.join('; ') : rawMsg
      toast.error(msg)
    }
    return Promise.reject(error)
  }
)

export function getCommonHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  }
  return headers
}

// Request Interceptor
api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = window.localStorage.getItem('token')
    if (token) {
      ;(config.headers as Record<string, string>)[
        'Authorization'
      ] = `Bearer ${token}`
    }
    const tenantId = window.localStorage.getItem('tenantId')
    if (tenantId) {
      ;(config.headers as Record<string, string>)[
        'X-Tenant-Id'
      ] = tenantId
    }
  }
  return config
})

// 统一解包后端业务信封 { success, data, message }，让业务层只拿裸数据。
// 非信封响应（无 success/data 字段）原样返回，保持兼容。
export function unwrap<T = any>(r: { data: any }): T {
  const body = r?.data
  if (body && typeof body === 'object' && 'success' in body && 'data' in body) {
    return body.data as T
  }
  return body as T
}
