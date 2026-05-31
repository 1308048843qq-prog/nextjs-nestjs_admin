import { api, unwrap } from '@/lib/api-client'

export const sysTenantApi = {
  list: (params?: Record<string, unknown>) =>
    api.get('/api/sys/tenant', { params }).then(unwrap),
  get: (id: number) =>
    api.get(`/api/sys/tenant/${id}`).then(unwrap),
  create: (data: Record<string, unknown>) =>
    api.post('/api/sys/tenant', data).then(unwrap),
  update: (id: number, data: Record<string, unknown>) =>
    api.put(`/api/sys/tenant/${id}`, data).then(unwrap),
  remove: (id: number) =>
    api.delete(`/api/sys/tenant/${id}`).then(unwrap),
}
