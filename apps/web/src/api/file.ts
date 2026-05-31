import { api, unwrap } from '@/lib/api-client'

export const storageApi = {
  upload: (file: File) => {
    const form = new FormData()
    form.append('file', file)
    return api.post('/api/storage/upload', form).then(unwrap) as Promise<{
      key: string;
      url: string;
    }>
  },
}

export const sysFileConfigApi = {
  list: (params?: Record<string, unknown>) =>
    api.get('/api/sys/file-config', { params }).then(unwrap),
  get: (id: number) =>
    api.get(`/api/sys/file-config/${id}`).then(unwrap),
  create: (data: Record<string, unknown>) =>
    api.post('/api/sys/file-config', data).then(unwrap),
  update: (id: number, data: Record<string, unknown>) =>
    api.put(`/api/sys/file-config/${id}`, data).then(unwrap),
  remove: (id: number) =>
    api.delete(`/api/sys/file-config/${id}`).then(unwrap),
  changeStatus: (id: number, status: number) =>
    api.put(`/api/sys/file-config/${id}/status`, { status }).then(unwrap),
  setMaster: (id: number) =>
    api.put(`/api/sys/file-config/${id}/master`).then(unwrap),
}

export const sysFileGroupApi = {
  list: (params?: Record<string, unknown>) =>
    api.get('/api/sys/file-group', { params }).then(unwrap),
  get: (id: number) =>
    api.get(`/api/sys/file-group/${id}`).then(unwrap),
  create: (data: Record<string, unknown>) =>
    api.post('/api/sys/file-group', data).then(unwrap),
  update: (id: number, data: Record<string, unknown>) =>
    api.put(`/api/sys/file-group/${id}`, data).then(unwrap),
  remove: (id: number) =>
    api.delete(`/api/sys/file-group/${id}`).then(unwrap),
}

export const sysFileApi = {
  list: (params?: Record<string, unknown>) =>
    api.get('/api/sys/file', { params }).then(unwrap),
  upload: (file: File, groupId?: number) => {
    const form = new FormData()
    form.append('file', file)
    const url = groupId ? `/api/sys/file/upload?groupId=${groupId}` : '/api/sys/file/upload'
    return api.post(url, form).then(unwrap)
  },
  remove: (id: number) =>
    api.delete(`/api/sys/file/${id}`).then(unwrap),
  download: (id: number) =>
    api.get(`/api/sys/file/download/${id}`).then(unwrap),
  preview: (id: number) =>
    api.get(`/api/sys/file/preview/${id}`).then(unwrap),
  rename: (id: number, name: string) =>
    api.put(`/api/sys/file/${id}/rename`, { name }).then(unwrap),
  move: (fileIds: number[], groupId: number) =>
    api.post('/api/sys/file/move', { fileIds, groupId }).then(unwrap),
  readText: (id: number) =>
    api.get(`/api/sys/file/text/${id}`, { responseType: 'text' }).then(unwrap),
}
