// 服务/缓存监控通用类型与格式化工具

export interface ServerInfo {
  cpu: { model: string; cores: number; usage: number }
  memory: { total: number; used: number; free: number; usagePercent: number }
  disk: {
    total: number
    used: number
    free: number
    usagePercent: number
  } | null
  sys: {
    platform: string
    release: string
    arch: string
    hostname: string
    nodeVersion: string
  }
  process: { pid: number; uptime: number; rss: number; heapUsed: number }
  loadAvg: number[]
}

export interface CacheInfo {
  info: {
    redis_version?: string
    uptime_in_seconds?: string | number
    connected_clients?: string | number
    used_memory?: string | number
    used_memory_human?: string
    maxmemory?: string | number
    maxmemory_human?: string
    used_memory_peak_human?: string
    mem_fragmentation_ratio?: string | number
    total_commands_processed?: string | number
    instantaneous_ops_per_sec?: string | number
    keyspace_hits?: string | number
    keyspace_misses?: string | number
  }
  dbSize: number
}

/** 将字节数格式化为可读字符串。 */
export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return "0 B"
  const units = ["B", "KB", "MB", "GB", "TB", "PB"]
  const i = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  )
  return `${(bytes / Math.pow(1024, i)).toFixed(i === 0 ? 0 : 2)} ${units[i]}`
}

/** 将秒数格式化为 天/时/分/秒。 */
export function formatUptime(seconds: number): string {
  const s = Math.floor(Number(seconds) || 0)
  const d = Math.floor(s / 86400)
  const h = Math.floor((s % 86400) / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const parts: string[] = []
  if (d > 0) parts.push(`${d}d`)
  if (h > 0) parts.push(`${h}h`)
  if (m > 0) parts.push(`${m}m`)
  parts.push(`${sec}s`)
  return parts.join(" ")
}

/** 根据使用率返回阈值对应的颜色类（<70 绿 / <90 黄 / 否则 红）。 */
export function usageColor(percent: number): string {
  if (percent < 70) return "bg-emerald-500"
  if (percent < 90) return "bg-amber-500"
  return "bg-destructive"
}
