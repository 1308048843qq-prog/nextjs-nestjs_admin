import { api } from '@/lib/api-client'

// 获取系统全局状态
export async function getStatus() {
  const res = await api.get('/api/status')
  return res.data
}

// 获取公告内容
export async function getNotice() {
  const res = await api.get('/api/notice')
  return res.data
}
