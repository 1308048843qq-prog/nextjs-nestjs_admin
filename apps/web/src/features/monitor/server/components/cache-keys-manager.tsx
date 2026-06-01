"use client"

import { useState } from "react"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { sysCacheApi } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { toast } from "sonner"
import { Key, Trash2, Search, RefreshCw, Layers, Eye, Clock, Type } from "lucide-react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from "@/components/ui/tooltip"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

interface ActionTooltipButtonProps extends React.ComponentPropsWithoutRef<typeof Button> {
  tooltip: string;
  children: React.ReactNode;
}

function ActionTooltipButton({ tooltip, children, ...props }: ActionTooltipButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger render={(triggerProps) => <span {...triggerProps} />}>
        <Button {...props}>
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        {tooltip}
      </TooltipContent>
    </Tooltip>
  );
}

export function CacheKeysManager() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [searchTerm, setSearchTerm] = useState("")
  const [pattern, setPattern] = useState("")

  // 弹窗状态管理 (取代 Trigger.asChild 以避开类型兼容问题)
  const [flushOpen, setFlushOpen] = useState(false)
  const [clearKey, setClearKey] = useState<string | null>(null)
  const [viewKey, setViewKey] = useState<string | null>(null)

  // 获取 Redis Keys 列表（支持 pattern 过滤）
  const { data: keys = [], isLoading, refetch, isRefetching } = useQuery<string[]>({
    queryKey: ["sys-cache-keys", pattern],
    queryFn: () => sysCacheApi.getKeys(pattern || undefined),
  })

  // 查看单个 key 的值
  const { data: keyValue, isLoading: valueLoading } = useQuery<{
    key: string; type: string; ttl: number; value: unknown
  } | null>({
    queryKey: ["sys-cache-value", viewKey],
    queryFn: () => viewKey ? sysCacheApi.getValue(viewKey) : null,
    enabled: !!viewKey,
  })

  // 清除单个 Key 或前缀的 Mutation
  const clearMutation = useMutation({
    mutationFn: (key: string) => sysCacheApi.clearCache(key),
    onSuccess: () => {
      toast.success("缓存清理成功")
      setClearKey(null)
      queryClient.invalidateQueries({ queryKey: ["sys-cache-keys"] })
      queryClient.invalidateQueries({ queryKey: ["sys-cache"] }) // 刷新缓存统计面板
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || "缓存清理失败")
    },
  })

  // 一键清空所有缓存 (Flush DB) 的 Mutation
  const flushAllMutation = useMutation({
    mutationFn: () => sysCacheApi.clearCache(),
    onSuccess: () => {
      toast.success("Redis 数据库已完全清空")
      setFlushOpen(false)
      queryClient.invalidateQueries({ queryKey: ["sys-cache-keys"] })
      queryClient.invalidateQueries({ queryKey: ["sys-cache"] })
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || "清空缓存失败")
    },
  })

  // 本地搜索过滤 Keys
  const filteredKeys = keys.filter((key) =>
    key.toLowerCase().includes(searchTerm.toLowerCase())
  )

  return (
    <TooltipProvider>
    <div className="space-y-4">
      {/* 头部操作栏 */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-card border rounded-xl p-4">
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-60">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="本地搜索..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 h-9"
            />
          </div>
          <div className="relative flex-1 sm:w-60">
            <Layers className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Redis pattern (如 sys:*)"
              value={pattern}
              onChange={(e) => setPattern(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && refetch()}
              className="pl-9 h-9"
            />
          </div>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isLoading || isRefetching}
            className="h-9"
          >
            <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${isRefetching ? "animate-spin" : ""}`} />
            刷新 Key 列表
          </Button>

          {/* 清空所有缓存的按钮 */}
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setFlushOpen(true)}
            className="h-9"
          >
            <Trash2 className="mr-1.5 h-3.5 w-3.5" />
            清空全部缓存
          </Button>
        </div>
      </div>

      {/* Keys 列表展示 */}
      <div className="rounded-xl border bg-card overflow-hidden">
        <div className="max-h-[500px] overflow-y-auto">
          <Table>
            <TableHeader className="sticky top-0 bg-muted/90 backdrop-blur z-10 shadow-sm">
              <TableRow>
                <TableHead className="w-12 text-center">#</TableHead>
                <TableHead>缓存 Key 名称</TableHead>
                <TableHead className="w-24 text-center">匹配模式</TableHead>
                <TableHead className="w-32 text-center">操作</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-10 text-muted-foreground">
                    <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-primary" />
                    正在拉取 Redis 缓存键列表...
                  </TableCell>
                </TableRow>
              ) : filteredKeys.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-10 text-muted-foreground">
                    {searchTerm ? "未找到匹配的缓存键" : "Redis 数据库中暂无缓存键"}
                  </TableCell>
                </TableRow>
              ) : (
                filteredKeys.map((key, idx) => {
                  // 智能分析 Key 所属前缀类型
                  let prefixBadge = "默认"
                  let badgeStyle = "bg-slate-500/10 text-slate-600 border-slate-500/20"
                  
                  if (key.startsWith("sys:user:")) {
                    prefixBadge = "用户"
                    badgeStyle = "bg-blue-500/10 text-blue-600 border-blue-500/20"
                  } else if (key.startsWith("sys:dict:")) {
                    prefixBadge = "字典"
                    badgeStyle = "bg-amber-500/10 text-amber-600 border-amber-500/20"
                  } else if (key.startsWith("sys:config:")) {
                    prefixBadge = "配置"
                    badgeStyle = "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                  } else if (key.startsWith("sys:tenant:")) {
                    prefixBadge = "租户"
                    badgeStyle = "bg-purple-500/10 text-purple-600 border-purple-500/20"
                  } else if (key.startsWith("token:")) {
                    prefixBadge = "授权"
                    badgeStyle = "bg-pink-500/10 text-pink-600 border-pink-500/20"
                  }

                  return (
                    <TableRow key={key} className="hover:bg-muted/30 transition-colors">
                      <TableCell className="text-center text-xs text-muted-foreground font-mono">
                        {idx + 1}
                      </TableCell>
                      <TableCell className="font-mono text-sm max-w-lg truncate flex items-center gap-2">
                        <Key className="h-3.5 w-3.5 text-primary shrink-0" />
                        <Tooltip>
                          <TooltipTrigger className="cursor-default truncate max-w-full block">
                            {key}
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs break-all">
                            {key}
                          </TooltipContent>
                        </Tooltip>
                      </TableCell>
                      <TableCell className="text-center">
                        <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium border ${badgeStyle}`}>
                          <Layers className="mr-1 h-3 w-3" />
                          {prefixBadge}
                        </span>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-1">
                          <ActionTooltipButton
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-primary hover:text-primary hover:bg-primary/10"
                            onClick={() => setViewKey(key)}
                            tooltip="查看值"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </ActionTooltipButton>
                          <ActionTooltipButton
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                            onClick={() => setClearKey(key)}
                            tooltip={t("monitor.cache.actions.clearKey")}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </ActionTooltipButton>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </div>
        <div className="bg-muted/40 p-3 border-t text-xs text-muted-foreground flex justify-between items-center">
          <span>
            共拉取到 <strong className="font-bold text-foreground">{keys.length}</strong> 个缓存键
            {searchTerm && `（过滤后显示 ${filteredKeys.length} 个）`}
          </span>
          <span className="hidden sm:inline">默认删除会包含以其为前缀匹配的所有关联缓存键</span>
        </div>
      </div>

      {/* 清空所有缓存的危险确认 Dialog */}
      <AlertDialog open={flushOpen} onOpenChange={setFlushOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>您确定要清空 Redis 数据库吗？</AlertDialogTitle>
            <AlertDialogDescription>
              此操作将运行 FlushDB 级命令，完全擦除当前 Redis 实例中的所有缓存键（包括会话、字典、系统配置及暂存数据等）。这可能导致当前在线用户需要重新登录或短暂接口加载变慢，请务必谨慎操作！
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90"
              onClick={() => flushAllMutation.mutate()}
            >
              确定清空所有
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 查看 Key 值的 Dialog */}
      <Dialog open={!!viewKey} onOpenChange={(open) => !open && setViewKey(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto overflow-x-hidden">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Key className="h-4 w-4" />
              缓存键详情
            </DialogTitle>
          </DialogHeader>
          {valueLoading ? (
            <div className="flex items-center justify-center py-8 text-muted-foreground">
              <RefreshCw className="h-5 w-5 animate-spin mr-2" />
              加载中...
            </div>
          ) : keyValue ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                <div className="flex items-center gap-2 bg-muted/50 rounded-lg p-3">
                  <Type className="h-4 w-4 text-primary" />
                  <div>
                    <div className="text-xs text-muted-foreground">类型</div>
                    <div className="font-medium">{keyValue.type}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 bg-muted/50 rounded-lg p-3">
                  <Clock className="h-4 w-4 text-primary" />
                  <div>
                    <div className="text-xs text-muted-foreground">TTL</div>
                    <div className="font-medium">
                      {keyValue.ttl === -1 ? "永久" : keyValue.ttl === -2 ? "已过期" : `${keyValue.ttl}s`}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 bg-muted/50 rounded-lg p-3 overflow-hidden">
                  <Key className="h-4 w-4 text-primary shrink-0" />
                  <div className="min-w-0 flex-1">
                    <div className="text-xs text-muted-foreground">Key</div>
                    <div className="font-mono text-xs truncate max-w-full" title={keyValue.key}>
                      {keyValue.key}
                    </div>
                  </div>
                </div>
              </div>
              <div>
                <div className="text-sm font-medium mb-2">值内容</div>
                <pre className="bg-muted/50 rounded-lg p-4 text-xs font-mono overflow-x-auto max-h-[300px] overflow-y-auto whitespace-pre-wrap break-all">
                  {typeof keyValue.value === "string"
                    ? keyValue.value
                    : JSON.stringify(keyValue.value, null, 2)}
                </pre>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">无法获取缓存值</div>
          )}
        </DialogContent>
      </Dialog>

      {/* 单个 Key 清理确认 Dialog */}
      <AlertDialog open={!!clearKey} onOpenChange={(open) => !open && setClearKey(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>确认清理缓存？</AlertDialogTitle>
            <AlertDialogDescription>
              确定要清理 Redis 缓存键：<code className="font-mono text-destructive bg-destructive/5 px-1 py-0.5 rounded">{clearKey}</code> 吗？
              清理后关联的功能将直接去数据库获取最新状态并重新生成缓存。
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90"
              onClick={() => clearKey && clearMutation.mutate(clearKey)}
            >
              确定清理
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
    </TooltipProvider>
  )
}
