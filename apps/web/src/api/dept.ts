import { api, unwrap } from '@/lib/api-client'

export const sysDeptApi = {
  list: (params?: Record<string, unknown>) =>
    api.get('/api/sys/dept', { params }).then(unwrap),
  tree: () =>
    api.get('/api/sys/dept/tree').then(unwrap),
  get: (id: number) =>
    api.get(`/api/sys/dept/${id}`).then(unwrap),
  create: (data: Record<string, unknown>) =>
    api.post('/api/sys/dept', data).then(unwrap),
  update: (id: number, data: Record<string, unknown>) =>
    api.put(`/api/sys/dept/${id}`, data).then(unwrap),
  remove: (id: number) =>
    api.delete(`/api/sys/dept/${id}`).then(unwrap),
}
