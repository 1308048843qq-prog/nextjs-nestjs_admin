import { api, unwrap } from '@/lib/api-client'

export interface SmsTestResult {
  success: boolean
  bizId?: string
  message?: string
  content?: string
}

export interface SmsLogItem {
  id: number
  phone: string
  content?: string | null
  provider?: string | null
  status: number
  resultMsg?: string | null
  smsType?: string | null
  bizType?: string | null
  templateId?: string | null
  sendTime?: string | null
  createdAt: string
}

export interface SmsLogPage {
  items: SmsLogItem[]
  total: number
  page: number
  pageSize: number
  totalPages: number
}

export const smsApi = {
  // 发送测试短信（需 sys:sms:test 权限）。后端读取已保存的短信配置。
  test: (phone: string) =>
    api.post('/api/sys/sms/test', { phone }).then(unwrap) as Promise<SmsTestResult>,
  // 短信发送记录（需 sys:sms:log 权限）。
  logs: (params: { phone?: string; status?: number; page?: number; pageSize?: number } = {}) =>
    api.get('/api/sys/sms/logs', { params }).then(unwrap) as Promise<SmsLogPage>,
}
