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

async function tryDecryptAndParse(encrypted: string): Promise<any> {
  let cleanEncrypted = encrypted
  if (typeof encrypted === "string") {
    const trimmed = encrypted.trim()
    if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
      try {
        cleanEncrypted = JSON.parse(trimmed)
      } catch {
        /* empty */
      }
    }
  }
  const decrypted = await decryptAesResponse(cleanEncrypted)
  if (decrypted === cleanEncrypted) return cleanEncrypted
  try {
    return JSON.parse(decrypted)
  } catch {
    return decrypted
  }
}

// 401 handling guard: prevent concurrent 401s from resetting auth multiple times
let isHandling401 = false

// Response Interceptor
api.interceptors.response.use(
  async (response) => {
    if (!response) return response

    // Case 1: The entire response body is an encrypted string (e.g. under full encrypt scope)
    if (
      response.data &&
      typeof response.data === 'string' &&
      response.data.includes('.')
    ) {
      try {
        response.data = await tryDecryptAndParse(response.data)
      } catch (err) {
        console.error('Decryption of full body failed in interceptor:', err)
      }
    }

    // Case 2: Only the response.data.data field is encrypted (envelope data field encryption)
    if (
      response.data &&
      typeof response.data === 'object' &&
      'success' in response.data &&
      'data' in response.data &&
      typeof response.data.data === 'string' &&
      response.data.data.includes('.')
    ) {
      try {
        response.data.data = await tryDecryptAndParse(response.data.data)
      } catch (err) {
        console.error('Decryption of data field failed in interceptor:', err)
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
        const msg = response.data.message || t('common.status.requestFailed')
        toast.error(msg)
      }
    }
    return response
  },
  (error) => {
    const skip = error?.config?.skipErrorHandler
    const status = error?.response?.status

    if (status === 401) {
      if (!isHandling401) {
        isHandling401 = true
        try {
          if (typeof window !== 'undefined') {
            window.localStorage.removeItem('token')
          }
          resetCryptoSession()
          useAuthStore.getState().auth.reset()
        } catch {
          /* empty */
        } finally {
          setTimeout(() => { isHandling401 = false }, 1000)
        }
      }

      if (!skip) {
        toast.error(t('common.status.sessionExpired'))
      }
    } else if (!skip) {
      const rawMsg = error?.response?.data?.message || error?.message || t('common.status.requestFailed')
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
