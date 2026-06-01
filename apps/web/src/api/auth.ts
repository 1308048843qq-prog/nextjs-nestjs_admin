import { api, unwrap } from '@/lib/api-client'

export async function getSelf() {
  const res = await api.get('/api/auth/info', {
    skipErrorHandler: true,
  })
  return res.data
}

export const authApi = {
  login: (data: { loginType?: string; username?: string; password?: string; phone?: string; smsCode?: string; captchaKey?: string; captchaCode?: string; rememberMe?: boolean; tenantCode?: string }) =>
    api.post('/api/auth/login', data).then(unwrap),
  logout: () =>
    api.post('/api/auth/logout').then(unwrap),
  info: () =>
    api.get('/api/auth/info').then(unwrap),
  captcha: () =>
    api.get('/api/auth/captcha').then(unwrap),
  slider: () =>
    api.get('/api/auth/slider').then(unwrap) as Promise<{ key: string; xTarget: number; yTarget: number }>,
  verifySlider: (data: { captchaKey: string; xPercent: number }) =>
    api.post('/api/auth/slider/verify', data).then(unwrap) as Promise<{ success: boolean }>,
  smsCode: (phone: string, scene?: 'login' | 'register') =>
    api.post('/api/auth/sms-code', { phone, scene }).then(unwrap),
  // 发送邮箱验证码（scene: register-注册校验 reset-重置密码）。
  emailCode: (email: string, scene?: 'register' | 'reset') =>
    api.post('/api/auth/email-code', { email, scene }).then(unwrap),
  // 通过邮箱验证码重置密码。
  resetPassword: (data: { email: string; code: string; newPassword: string }) =>
    api.post('/api/auth/reset-password', data).then(unwrap),
  register: (data: { username: string; password: string; nickname?: string; email?: string; phone?: string; emailCode?: string; smsCode?: string; captchaKey: string; captchaCode: string; tenantCode?: string }) =>
    api.post('/api/auth/register', data).then(unwrap),
}

export const cryptoApi = {
  config: () =>
    api.get('/api/crypto/config', { skipErrorHandler: true }).then(unwrap),
  exchangeKey: (clientPublicKey: string) =>
    api.post('/api/crypto/exchange-key', { clientPublicKey }).then(unwrap) as Promise<{ encryptedAesKey: string }>,
  regenerateKey: () =>
    api.post('/api/crypto/refresh').then(unwrap) as Promise<{ publicKey: string }>,
}
