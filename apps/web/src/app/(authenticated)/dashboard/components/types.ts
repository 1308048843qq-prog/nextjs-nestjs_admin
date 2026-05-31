export interface RecentLogin {
  id: number
  username: string
  ipaddr: string
  loginLocation: string
  browser: string
  os: string
  status: number
  loginTime: string
}

export interface LoginTrendPoint {
  date: string
  count: number
}

export interface DashboardStats {
  totalUsers: number
  totalRoles: number
  totalDepts: number
  todayOperLogCount: number
  onlineCount: number
  recentLogins: RecentLogin[]
  loginTrend: LoginTrendPoint[]
}
