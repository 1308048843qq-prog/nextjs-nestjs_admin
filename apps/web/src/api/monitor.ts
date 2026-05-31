import { api, unwrap } from '@/lib/api-client'

// 在线用户监控
export const sysOnlineApi = {
  list: (params?: Record<string, unknown>) =>
    api.get('/api/sys/monitor/online', { params }).then(unwrap),
  forceLogout: (jti: string) =>
    api.delete(`/api/sys/monitor/online/${jti}`).then(unwrap),
}

// 服务器监控
export const sysServerApi = {
  get: () => api.get('/api/sys/monitor/server').then(unwrap),
}

// 缓存监控
export const sysCacheApi = {
  get: () => api.get('/api/sys/monitor/cache').then(unwrap),
  getKeys: (pattern?: string) =>
    api.get('/api/sys/monitor/cache/keys', { params: { pattern } }).then(unwrap),
  getValue: (key: string) =>
    api.get('/api/sys/monitor/cache/value', { params: { key } }).then(unwrap),
  clearCache: (key?: string) =>
    api.delete('/api/sys/monitor/cache', { params: { key } }).then(unwrap),
}

// 服务器 SSH 监控管理
export const sysServerManagerApi = {
  list: (params?: Record<string, unknown>) =>
    api.get('/api/sys/monitor/server-manager', { params }).then(unwrap),
  all: () =>
    api.get('/api/sys/monitor/server-manager/all').then(unwrap),
  get: (id: number) =>
    api.get(`/api/sys/monitor/server-manager/${id}`).then(unwrap),
  create: (data: Record<string, unknown>) =>
    api.post('/api/sys/monitor/server-manager', data).then(unwrap),
  update: (data: Record<string, unknown>) =>
    api.put('/api/sys/monitor/server-manager', data).then(unwrap),
  remove: (id: number) =>
    api.delete(`/api/sys/monitor/server-manager/${id}`).then(unwrap),
  test: (id: number) =>
    api.post(`/api/sys/monitor/server-manager/test/${id}`).then(unwrap),
  testTemp: (data: Record<string, unknown>) =>
    api.post('/api/sys/monitor/server-manager/test', data).then(unwrap),
}

// 定时任务（含调度日志）
export const sysJobApi = {
  stats: () =>
    api.get('/api/sys/job/stats').then(unwrap),
  list: (params?: Record<string, unknown>) =>
    api.get('/api/sys/job', { params }).then(unwrap),
  get: (id: number) =>
    api.get(`/api/sys/job/${id}`).then(unwrap),
  create: (data: Record<string, unknown>) =>
    api.post('/api/sys/job', data).then(unwrap),
  update: (id: number, data: Record<string, unknown>) =>
    api.put(`/api/sys/job/${id}`, data).then(unwrap),
  remove: (id: number) =>
    api.delete(`/api/sys/job/${id}`).then(unwrap),
  changeStatus: (id: number, status: number) =>
    api.put(`/api/sys/job/${id}/status`, { status }).then(unwrap),
  runOnce: (id: number) =>
    api.post(`/api/sys/job/${id}/run`).then(unwrap),
  // 调度日志
  logList: (params?: Record<string, unknown>) =>
    api.get('/api/sys/job/log', { params }).then(unwrap),
  logRemove: (id: number) =>
    api.delete(`/api/sys/job/log/${id}`).then(unwrap),
  logClean: () =>
    api.delete('/api/sys/job/log/clean').then(unwrap),
}

// 登录日志
export const sysLoginLogApi = {
  list: (params?: Record<string, unknown>) =>
    api.get('/api/monitor/log/loginlog', { params }).then(unwrap),
  remove: (id: number) =>
    api.delete(`/api/monitor/log/loginlog/${id}`).then(unwrap),
  clean: () =>
    api.delete('/api/monitor/log/loginlog/clean').then(unwrap),
}

// 操作日志
export const sysOperLogApi = {
  list: (params?: Record<string, unknown>) =>
    api.get('/api/monitor/log/operlog', { params }).then(unwrap),
  remove: (id: number) =>
    api.delete(`/api/monitor/log/operlog/${id}`).then(unwrap),
  clean: () =>
    api.delete('/api/monitor/log/operlog/clean').then(unwrap),
}

// API Access Log
export const sysAccessLogApi = {
  list: (params?: Record<string, unknown>) =>
    api.get('/api/sys/monitor/access-log', { params }).then(unwrap),
  stats: () =>
    api.get('/api/sys/monitor/access-log/stats').then(unwrap),
  remove: (id: number) =>
    api.delete(`/api/sys/monitor/access-log/${id}`).then(unwrap),
  clean: () =>
    api.delete('/api/sys/monitor/access-log/clean').then(unwrap),
}
