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

/** 项目分组（树/分类） */
export const projectGroupApi = {
  tree: (params?: Record<string, unknown>) =>
    api.get('/api/project/group/tree', { params }).then(unwrap),
  list: (params?: Record<string, unknown>) =>
    api.get('/api/project/group', { params }).then(unwrap),
  get: (id: number) =>
    api.get(`/api/project/group/${id}`).then(unwrap),
  create: (data: Record<string, unknown>) =>
    api.post('/api/project/group', data).then(unwrap),
  update: (id: number, data: Record<string, unknown>) =>
    api.put(`/api/project/group/${id}`, data).then(unwrap),
  remove: (id: number) =>
    api.delete(`/api/project/group/${id}`).then(unwrap),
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
  gantt: (projectId: number) =>
    api.get('/api/project/task/gantt', { params: { projectId } }).then(unwrap),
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
  // 任务依赖（甘特图依赖连线）
  listDeps: (projectId: number) =>
    api.get('/api/project/task/dep', { params: { projectId } }).then(unwrap),
  addDep: (data: { projectId: number; fromTaskId: number; toTaskId: number; type?: number }) =>
    api.post('/api/project/task/dep', data).then(unwrap),
  removeDep: (id: number) =>
    api.delete(`/api/project/task/dep/${id}`).then(unwrap),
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

// ── 三期（管控版） ──────────────────────────────────────────

/** 风险管理 */
export const projectRiskApi = {
  list: (params?: Record<string, unknown>) =>
    api.get('/api/project/risk', { params }).then(unwrap),
  create: (data: Record<string, unknown>) =>
    api.post('/api/project/risk', data).then(unwrap),
  update: (id: number, data: Record<string, unknown>) =>
    api.put(`/api/project/risk/${id}`, data).then(unwrap),
  remove: (id: number) =>
    api.delete(`/api/project/risk/${id}`).then(unwrap),
}

/** 问题管理 */
export const projectIssueApi = {
  list: (params?: Record<string, unknown>) =>
    api.get('/api/project/issue', { params }).then(unwrap),
  create: (data: Record<string, unknown>) =>
    api.post('/api/project/issue', data).then(unwrap),
  update: (id: number, data: Record<string, unknown>) =>
    api.put(`/api/project/issue/${id}`, data).then(unwrap),
  remove: (id: number) =>
    api.delete(`/api/project/issue/${id}`).then(unwrap),
}

/** 变更管理 */
export const projectChangeApi = {
  list: (params?: Record<string, unknown>) =>
    api.get('/api/project/change', { params }).then(unwrap),
  create: (data: Record<string, unknown>) =>
    api.post('/api/project/change', data).then(unwrap),
  update: (id: number, data: Record<string, unknown>) =>
    api.put(`/api/project/change/${id}`, data).then(unwrap),
  submit: (id: number, approverId: number) =>
    api.post(`/api/project/change/${id}/submit`, { approverId }).then(unwrap),
  remove: (id: number) =>
    api.delete(`/api/project/change/${id}`).then(unwrap),
}

/** 审批管理 */
export const projectApprovalApi = {
  list: (params?: Record<string, unknown>) =>
    api.get('/api/project/approval', { params }).then(unwrap),
  decide: (id: number, data: { status: number; comment?: string }) =>
    api.post(`/api/project/approval/${id}/decide`, data).then(unwrap),
}

/** 项目验收 */
export const projectAcceptanceApi = {
  list: (params?: Record<string, unknown>) =>
    api.get('/api/project/acceptance', { params }).then(unwrap),
  create: (data: Record<string, unknown>) =>
    api.post('/api/project/acceptance', data).then(unwrap),
  update: (id: number, data: Record<string, unknown>) =>
    api.put(`/api/project/acceptance/${id}`, data).then(unwrap),
  decide: (id: number, data: { conclusion: number; content?: string }) =>
    api.post(`/api/project/acceptance/${id}/decide`, data).then(unwrap),
  remove: (id: number) =>
    api.delete(`/api/project/acceptance/${id}`).then(unwrap),
}

/** 项目归档 / 取消归档 */
export const projectArchiveApi = {
  archive: (id: number) =>
    api.put(`/api/project/project/${id}/archive`).then(unwrap),
  unarchive: (id: number) =>
    api.put(`/api/project/project/${id}/unarchive`).then(unwrap),
}

// ── 四期（经营版） ──────────────────────────────────────────

/** 工时管理 */
export const projectTimelogApi = {
  list: (params?: Record<string, unknown>) =>
    api.get('/api/project/timelog', { params }).then(unwrap),
  create: (data: Record<string, unknown>) =>
    api.post('/api/project/timelog', data).then(unwrap),
  update: (id: number, data: Record<string, unknown>) =>
    api.put(`/api/project/timelog/${id}`, data).then(unwrap),
  remove: (id: number) =>
    api.delete(`/api/project/timelog/${id}`).then(unwrap),
}

/** 资源投入 + 人员负载 */
export const projectResourceApi = {
  list: (params?: Record<string, unknown>) =>
    api.get('/api/project/resource', { params }).then(unwrap),
  create: (data: Record<string, unknown>) =>
    api.post('/api/project/resource', data).then(unwrap),
  update: (id: number, data: Record<string, unknown>) =>
    api.put(`/api/project/resource/${id}`, data).then(unwrap),
  remove: (id: number) =>
    api.delete(`/api/project/resource/${id}`).then(unwrap),
  load: () => api.get('/api/project/resource/load').then(unwrap),
}

/** 项目预算 + 偏差汇总 */
export const projectBudgetApi = {
  list: (params?: Record<string, unknown>) =>
    api.get('/api/project/budget', { params }).then(unwrap),
  create: (data: Record<string, unknown>) =>
    api.post('/api/project/budget', data).then(unwrap),
  update: (id: number, data: Record<string, unknown>) =>
    api.put(`/api/project/budget/${id}`, data).then(unwrap),
  remove: (id: number) =>
    api.delete(`/api/project/budget/${id}`).then(unwrap),
  summary: (projectId: number) =>
    api.get('/api/project/budget/summary', { params: { projectId } }).then(unwrap),
}

/** 项目成本 */
export const projectCostApi = {
  list: (params?: Record<string, unknown>) =>
    api.get('/api/project/cost', { params }).then(unwrap),
  create: (data: Record<string, unknown>) =>
    api.post('/api/project/cost', data).then(unwrap),
  update: (id: number, data: Record<string, unknown>) =>
    api.put(`/api/project/cost/${id}`, data).then(unwrap),
  remove: (id: number) =>
    api.delete(`/api/project/cost/${id}`).then(unwrap),
}

// ── 五期（决策版 / 数据分析） ────────────────────────────────

/** 项目数据分析（只读聚合） */
export const projectAnalyticsApi = {
  overview: () =>
    api.get('/api/project/analytics/overview').then(unwrap),
  progress: () =>
    api.get('/api/project/analytics/progress').then(unwrap),
  task: (projectId?: number) =>
    api.get('/api/project/analytics/task', { params: projectId ? { projectId } : {} }).then(unwrap),
  timelog: (projectId?: number) =>
    api.get('/api/project/analytics/timelog', { params: projectId ? { projectId } : {} }).then(unwrap),
  cost: (projectId?: number) =>
    api.get('/api/project/analytics/cost', { params: projectId ? { projectId } : {} }).then(unwrap),
  risk: (projectId?: number) =>
    api.get('/api/project/analytics/risk', { params: projectId ? { projectId } : {} }).then(unwrap),
  health: (projectId: number) =>
    api.get('/api/project/analytics/health', { params: { projectId } }).then(unwrap),
  cockpit: () =>
    api.get('/api/project/analytics/cockpit').then(unwrap),
}
