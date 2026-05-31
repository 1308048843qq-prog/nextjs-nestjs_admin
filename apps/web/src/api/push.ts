import { api, unwrap } from '@/lib/api-client'

export interface PushSendResult {
  channel: string
  success: boolean
  message?: string
}

export const pushApi = {
  // 发送测试推送到所有已启用通道（需 sys:push:test 权限）。
  test: (message?: string) =>
    api.post('/api/sys/push/test', { message }).then(unwrap) as Promise<
      PushSendResult[]
    >,
}
