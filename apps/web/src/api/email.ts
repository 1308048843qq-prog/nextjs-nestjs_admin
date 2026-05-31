import { api, unwrap } from '@/lib/api-client'

export interface EmailTestResult {
  mode: 'smtp' | 'json'
  messageId?: string
  preview?: string
}

export const emailApi = {
  // 发送测试邮件（需 sys:email:test 权限）。后端读取已保存的 SMTP 配置。
  test: (to: string) =>
    api.post('/api/sys/email/test', { to }).then(unwrap) as Promise<EmailTestResult>,
}
