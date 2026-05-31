import { api, unwrap } from '@/lib/api-client'

export const sysUserApi = {
  list: (params?: Record<string, unknown>) =>
    api.get('/api/sys/user', { params }).then(unwrap),
  get: (id: number) =>
    api.get(`/api/sys/user/${id}`).then(unwrap),
  create: (data: Record<string, unknown>) =>
    api.post('/api/sys/user', data).then(unwrap),
  update: (id: number, data: Record<string, unknown>) =>
    api.put(`/api/sys/user/${id}`, data).then(unwrap),
  remove: (id: number) =>
    api.delete(`/api/sys/user/${id}`).then(unwrap),
  batchRemove: (ids: number[]) =>
    api.delete('/api/sys/user/batch', { data: { ids } }).then(unwrap),
  changeStatus: (id: number, status: number) =>
    api.put(`/api/sys/user/${id}/status`, { status }).then(unwrap),
  resetPassword: (id: number, password?: string) =>
    api.put(`/api/sys/user/${id}/reset-password`, { password }).then(unwrap),
  assignRoles: (id: number, roleIds: number[]) =>
    api.put(`/api/sys/user/${id}/roles`, { roleIds }).then(unwrap),
  exportUsers: (params?: Record<string, unknown>) =>
    api.get('/api/sys/user/export', { params, responseType: 'blob' }),
  getTemplate: () =>
    api.get('/api/sys/user/template', { responseType: 'blob' }),
  importUsers: (file: File) => {
    const form = new FormData()
    form.append('file', file)
    return api.post('/api/sys/user/import', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }).then(unwrap)
  },
  changeQuitStatus: (id: number, isQuit: number) =>
    api.post(`/api/sys/user/${id}/quit`, { isQuit }).then(unwrap),
  approve: (id: number) =>
    api.post(`/api/sys/user/${id}/approve`).then(unwrap),
  reject: (id: number) =>
    api.post(`/api/sys/user/${id}/reject`).then(unwrap),
}
