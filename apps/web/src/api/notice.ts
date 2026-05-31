import { api, unwrap } from '@/lib/api-client'

export const sysNoticeApi = {
  list: (params?: Record<string, unknown>) =>
    api.get('/api/sys/notice', { params }).then(unwrap),
  get: (id: number) =>
    api.get(`/api/sys/notice/${id}`).then(unwrap),
  create: (data: Record<string, unknown>) =>
    api.post('/api/sys/notice', data).then(unwrap),
  update: (id: number, data: Record<string, unknown>) =>
    api.put(`/api/sys/notice/${id}`, data).then(unwrap),
  remove: (id: number) =>
    api.delete(`/api/sys/notice/${id}`).then(unwrap),
  publish: (id: number) =>
    api.put(`/api/sys/notice/${id}/publish`).then(unwrap),
  myList: (params?: Record<string, unknown>) =>
    api.get('/api/sys/notice/my-list', { params }).then(unwrap),
  unreadCount: () =>
    api.get('/api/sys/notice/unread-count').then(unwrap) as Promise<{ count: number }>,
  read: (id: number) =>
    api.put(`/api/sys/notice/read/${id}`).then(unwrap),
  readAll: () =>
    api.put('/api/sys/notice/read-all').then(unwrap),
  sendLogs: (id: number, params?: Record<string, unknown>) =>
    api.get(`/api/sys/notice/${id}/send-logs`, { params }).then(unwrap),
  retry: (id: number) =>
    api.post(`/api/sys/notice/${id}/retry`).then(unwrap),
}
