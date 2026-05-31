import { api, unwrap } from '@/lib/api-client'

export const sysMenuApi = {
  list: (params?: Record<string, unknown>) =>
    api.get('/api/sys/menu', { params }).then(unwrap),
  tree: (params?: Record<string, unknown>) =>
    api.get('/api/sys/menu/tree', { params }).then(unwrap),
  get: (id: number) =>
    api.get(`/api/sys/menu/${id}`).then(unwrap),
  create: (data: Record<string, unknown>) =>
    api.post('/api/sys/menu', data).then(unwrap),
  update: (id: number, data: Record<string, unknown>) =>
    api.put(`/api/sys/menu/${id}`, data).then(unwrap),
  remove: (id: number) =>
    api.delete(`/api/sys/menu/${id}`).then(unwrap),
}
