import { api, unwrap } from '@/lib/api-client'

/** 项目台账 / 详情 / 状态流转 */
export const projectApi = {
  list: (params?: Record<string, unknown>) =>
    api.get('/api/project/project', { params }).then(unwrap),
  get: (id: number) =>
    api.get(`/api/project/project/${id}`).then(unwrap),
  activities: (id: number, params?: Record<string, unknown>) =>
    api.get(`/api/project/project/${id}/activities`, { params }).then(unwrap),
  create: (data: Record<string, unknown>) =>
    api.post('/api/project/project', data).then(unwrap),
  update: (id: number, data: Record<string, unknown>) =>
    api.put(`/api/project/project/${id}`, data).then(unwrap),
  changeStatus: (id: number, status: number) =>
    api.put(`/api/project/project/${id}/status`, { status }).then(unwrap),
  remove: (id: number) =>
    api.delete(`/api/project/project/${id}`).then(unwrap),
}

/** 项目成员 */
export const projectMemberApi = {
  list: (projectId: number) =>
    api.get('/api/project/member', { params: { projectId } }).then(unwrap),
  create: (data: Record<string, unknown>) =>
    api.post('/api/project/member', data).then(unwrap),
  update: (id: number, data: Record<string, unknown>) =>
    api.put(`/api/project/member/${id}`, data).then(unwrap),
  setOwner: (projectId: number, userId: number) =>
    api.put(`/api/project/member/owner/${projectId}/${userId}`).then(unwrap),
  remove: (id: number) =>
    api.delete(`/api/project/member/${id}`).then(unwrap),
}

/** 项目阶段 */
export const projectStageApi = {
  list: (projectId: number) =>
    api.get('/api/project/stage', { params: { projectId } }).then(unwrap),
  get: (id: number) =>
    api.get(`/api/project/stage/${id}`).then(unwrap),
  create: (data: Record<string, unknown>) =>
    api.post('/api/project/stage', data).then(unwrap),
  update: (id: number, data: Record<string, unknown>) =>
    api.put(`/api/project/stage/${id}`, data).then(unwrap),
  remove: (id: number) =>
    api.delete(`/api/project/stage/${id}`).then(unwrap),
}

/** 项目任务 / 我的任务 */
export const projectTaskApi = {
  list: (params?: Record<string, unknown>) =>
    api.get('/api/project/task', { params }).then(unwrap),
  myTasks: (params?: Record<string, unknown>) =>
    api.get('/api/project/task/my', { params }).then(unwrap),
  myStats: () =>
    api.get('/api/project/task/my/stats').then(unwrap),
  get: (id: number) =>
    api.get(`/api/project/task/${id}`).then(unwrap),
  create: (data: Record<string, unknown>) =>
    api.post('/api/project/task', data).then(unwrap),
  update: (id: number, data: Record<string, unknown>) =>
    api.put(`/api/project/task/${id}`, data).then(unwrap),
  changeStatus: (id: number, status: number) =>
    api.put(`/api/project/task/${id}/status`, { status }).then(unwrap),
  remove: (id: number) =>
    api.delete(`/api/project/task/${id}`).then(unwrap),
}

/** 任务评论（协同版） */
export const projectCommentApi = {
  list: (taskId: number, params?: Record<string, unknown>) =>
    api.get('/api/project/comment', { params: { taskId, ...params } }).then(unwrap),
  create: (data: { taskId: number; content: string }) =>
    api.post('/api/project/comment', data).then(unwrap),
  update: (id: number, data: { content: string }) =>
    api.put(`/api/project/comment/${id}`, data).then(unwrap),
  remove: (id: number) =>
    api.delete(`/api/project/comment/${id}`).then(unwrap),
}

/** 项目 / 任务附件（协同版） */
export const projectAttachmentApi = {
  list: (params: { projectId?: number; taskId?: number }) =>
    api.get('/api/project/attachment', { params }).then(unwrap),
  create: (data: { projectId: number; taskId?: number; fileId: number }) =>
    api.post('/api/project/attachment', data).then(unwrap),
  remove: (id: number) =>
    api.delete(`/api/project/attachment/${id}`).then(unwrap),
}

/** 到期 / 延期提醒（协同版） */
export const projectReminderApi = {
  run: () => api.post('/api/project/reminder/run').then(unwrap),
}
