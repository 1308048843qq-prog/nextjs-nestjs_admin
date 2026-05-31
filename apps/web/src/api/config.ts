import { api, unwrap } from '@/lib/api-client'

export const sysConfigApi = {
  list: () =>
    api.get('/api/sys/config').then(unwrap),
  getGroup: (code: string) =>
    api.get(`/api/sys/config/group/${code}`).then(unwrap),
  updateGroup: (code: string, data: Record<string, unknown>) =>
    api.put(`/api/sys/config/group/${code}`, data).then(unwrap),
  // 公开配置（无需登录）：供登录/注册页与水印消费，严格不含密文。
  getPublic: () =>
    api.get('/api/sys/config/public', { skipErrorHandler: true }).then(unwrap),
  // 刷新全部配置缓存（需 sys:config:refresh 权限）。
  refresh: () =>
    api.post('/api/sys/config/refresh').then(unwrap),
}
