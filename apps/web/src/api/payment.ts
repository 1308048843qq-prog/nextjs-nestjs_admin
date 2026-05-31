import { api, unwrap } from '@/lib/api-client'

export interface PaymentOrderResult {
  success: boolean
  provider: string
  orderNo: string
  amount: number
  subject: string
  payUrl?: string
  codeUrl?: string
  message?: string
}

export const paymentApi = {
  // 创建测试订单（需 sys:payment:test 权限）。
  testOrder: (data: { amount?: number; subject?: string } = {}) =>
    api.post('/api/sys/payment/test-order', data).then(unwrap) as Promise<
      PaymentOrderResult
    >,
}
