import { api, unwrap } from '@/lib/api-client'

// 个人中心（资料 + 改密码）
export const profileApi = {
  update: (data: Record<string, unknown>) =>
    api.put('/api/sys/user/profile', data).then(unwrap),
  changePassword: (data: { oldPassword: string; newPassword: string }) =>
    api.put('/api/sys/user/profile/password', data).then(unwrap),
}
