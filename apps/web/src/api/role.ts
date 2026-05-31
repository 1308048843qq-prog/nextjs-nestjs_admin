import { api, unwrap } from '@/lib/api-client'

export const sysRoleApi = {
  list: (params?: Record<string, unknown>) =>
    api.get('/api/sys/role', { params }).then(unwrap),
  simple: () =>
    api.get('/api/sys/role/simple').then(unwrap),
  get: (id: number) =>
    api.get(`/api/sys/role/${id}`).then(unwrap),
  create: (data: Record<string, unknown>) =>
    api.post('/api/sys/role', data).then(unwrap),
  update: (id: number, data: Record<string, unknown>) =>
    api.put(`/api/sys/role/${id}`, data).then(unwrap),
  remove: (id: number) =>
    api.delete(`/api/sys/role/${id}`).then(unwrap),
  changeStatus: (id: number, status: number) =>
    api.put(`/api/sys/role/${id}/status`, { status }).then(unwrap),
  assignMenus: (id: number, menuIds: number[]) =>
    api.put(`/api/sys/role/${id}/menus`, { menuIds }).then(unwrap),
}
