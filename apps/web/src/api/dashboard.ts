import { api, unwrap } from '@/lib/api-client'

// 仪表盘统计
export const dashboardApi = {
  stats: () => api.get('/api/dashboard/stats').then(unwrap),
  changelog: () => api.get('/api/dashboard/changelog').then(unwrap),
}
