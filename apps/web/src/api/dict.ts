import { api, unwrap } from '@/lib/api-client'

export const sysDictTypeApi = {
  list: (params?: Record<string, unknown>) =>
    api.get('/api/sys/dict/type', { params }).then(unwrap),
  get: (id: number) =>
    api.get(`/api/sys/dict/type/${id}`).then(unwrap),
  create: (data: Record<string, unknown>) =>
    api.post('/api/sys/dict/type', data).then(unwrap),
  update: (id: number, data: Record<string, unknown>) =>
    api.put(`/api/sys/dict/type/${id}`, data).then(unwrap),
  remove: (id: number) =>
    api.delete(`/api/sys/dict/type/${id}`).then(unwrap),
}

export const sysDictDataApi = {
  list: (params?: Record<string, unknown>) =>
    api.get('/api/sys/dict/data', { params }).then(unwrap),
  get: (id: number) =>
    api.get(`/api/sys/dict/data/${id}`).then(unwrap),
  create: (data: Record<string, unknown>) =>
    api.post('/api/sys/dict/data', data).then(unwrap),
  update: (id: number, data: Record<string, unknown>) =>
    api.put(`/api/sys/dict/data/${id}`, data).then(unwrap),
  remove: (id: number) =>
    api.delete(`/api/sys/dict/data/${id}`).then(unwrap),
}
