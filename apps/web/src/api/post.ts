import { api, unwrap } from '@/lib/api-client'

export const sysPostApi = {
  list: (params?: Record<string, unknown>) =>
    api.get('/api/sys/post', { params }).then(unwrap),
  get: (id: number) =>
    api.get(`/api/sys/post/${id}`).then(unwrap),
  create: (data: Record<string, unknown>) =>
    api.post('/api/sys/post', data).then(unwrap),
  update: (id: number, data: Record<string, unknown>) =>
    api.put(`/api/sys/post/${id}`, data).then(unwrap),
  remove: (id: number) =>
    api.delete(`/api/sys/post/${id}`).then(unwrap),
  move: (id: number, parentId: number | null) =>
    api.post(`/api/sys/post/${id}/move`, { parentId }).then(unwrap),
}
