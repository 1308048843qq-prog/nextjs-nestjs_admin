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
      toast.success(t("monitor.cache.msg.clearSuccess"))
      setClearKey(null)
      queryClient.invalidateQueries({ queryKey: ["sys-cache-keys"] })
      queryClient.invalidateQueries({ queryKey: ["sys-cache"] }) // 刷新缓存统计面板
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || t("monitor.cache.msg.clearFail"))
    },
  })

  // 一键清空所有缓存 (Flush DB) 的 Mutation
  const flushAllMutation = useMutation({
    mutationFn: () => sysCacheApi.clearCache(),
    onSuccess: () => {
      toast.success(t("monitor.cache.msg.flushSuccess"))
      setFlushOpen(false)
      queryClient.invalidateQueries({ queryKey: ["sys-cache-keys"] })
      queryClient.invalidateQueries({ queryKey: ["sys-cache"] })
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || t("monitor.cache.msg.flushFail"))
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
              placeholder={t("monitor.cache.searchPlaceholder")}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 h-9"
            />
          </div>
          <div className="relative flex-1 sm:w-60">
            <Layers className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={t("monitor.cache.patternPlaceholder")}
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
            {t("monitor.cache.actions.refresh")}
          </Button>

          {/* 清空所有缓存的按钮 */}
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setFlushOpen(true)}
            className="h-9"
          >
            <Trash2 className="mr-1.5 h-3.5 w-3.5" />
            {t("monitor.cache.actions.flush")}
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
                <TableHead>{t("monitor.cache.fields.keyName")}</TableHead>
                <TableHead className="w-24 text-center">{t("monitor.cache.fields.pattern")}</TableHead>
                <TableHead className="w-32 text-center">{t("common.actions.action")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-10 text-muted-foreground">
                    <RefreshCw className="h-5 w-5 animate-spin mx-auto mb-2 text-primary" />
                    {t("monitor.cache.msg.fetchingKeys")}
                  </TableCell>
                </TableRow>
              ) : filteredKeys.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center py-10 text-muted-foreground">
                    {searchTerm ? t("monitor.cache.msg.noMatchKeys") : t("monitor.cache.msg.noKeys")}
                  </TableCell>
                </TableRow>
              ) : (
                filteredKeys.map((key, idx) => {
                  // 智能分析 Key 所属前缀类型
                  let prefixBadge = t("monitor.cache.prefix.default")
                  let badgeStyle = "bg-slate-500/10 text-slate-600 border-slate-500/20"
                  
                  if (key.startsWith("sys:user:")) {
                    prefixBadge = t("monitor.cache.prefix.user")
                    badgeStyle = "bg-blue-500/10 text-blue-600 border-blue-500/20"
                  } else if (key.startsWith("sys:dict:")) {
                    prefixBadge = t("monitor.cache.prefix.dict")
                    badgeStyle = "bg-amber-500/10 text-amber-600 border-amber-500/20"
                  } else if (key.startsWith("sys:config:")) {
                    prefixBadge = t("monitor.cache.prefix.config")
                    badgeStyle = "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                  } else if (key.startsWith("sys:tenant:")) {
                    prefixBadge = t("monitor.cache.prefix.tenant")
                    badgeStyle = "bg-purple-500/10 text-purple-600 border-purple-500/20"
                  } else if (key.startsWith("token:")) {
                    prefixBadge = t("monitor.cache.prefix.auth")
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
                            tooltip={t("monitor.cache.actions.viewValue")}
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
            {t("monitor.cache.info.totalKeys", { count: keys.length })}
            {searchTerm && ` (${t("monitor.cache.info.filteredKeys", { count: filteredKeys.length })})`}
          </span>
          <span className="hidden sm:inline">{t("monitor.cache.info.deleteDesc")}</span>
        </div>
      </div>

      {/* 清空所有缓存的危险确认 Dialog */}
      <AlertDialog open={flushOpen} onOpenChange={setFlushOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("monitor.cache.confirm.flushTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("monitor.cache.confirm.flushDesc")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.actions.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90"
              onClick={() => flushAllMutation.mutate()}
            >
              {t("monitor.cache.confirm.flushConfirm")}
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
              {t("monitor.cache.details.title")}
            </DialogTitle>
          </DialogHeader>
          {valueLoading ? (
            <div className="flex items-center justify-center py-8 text-muted-foreground">
              <RefreshCw className="h-5 w-5 animate-spin mr-2" />
              {t("common.loading")}
            </div>
          ) : keyValue ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                <div className="flex items-center gap-2 bg-muted/50 rounded-lg p-3">
                  <Type className="h-4 w-4 text-primary" />
                  <div>
                    <div className="text-xs text-muted-foreground">{t("monitor.cache.details.type")}</div>
                    <div className="font-medium">{keyValue.type}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 bg-muted/50 rounded-lg p-3">
                  <Clock className="h-4 w-4 text-primary" />
                  <div>
                    <div className="text-xs text-muted-foreground">TTL</div>
                    <div className="font-medium">
                      {keyValue.ttl === -1 ? t("monitor.cache.details.permanent") : keyValue.ttl === -2 ? t("monitor.cache.details.expired") : `${keyValue.ttl}s`}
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
                <div className="text-sm font-medium mb-2">{t("monitor.cache.details.valueContent")}</div>
                <pre className="bg-muted/50 rounded-lg p-4 text-xs font-mono overflow-x-auto max-h-[300px] overflow-y-auto whitespace-pre-wrap break-all">
                  {typeof keyValue.value === "string"
                    ? keyValue.value
                    : JSON.stringify(keyValue.value, null, 2)}
                </pre>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">{t("monitor.cache.details.fetchFail")}</div>
          )}
        </DialogContent>
      </Dialog>

      {/* 单个 Key 清理确认 Dialog */}
      <AlertDialog open={!!clearKey} onOpenChange={(open) => !open && setClearKey(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("monitor.cache.confirm.clearTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("monitor.cache.confirm.clearDescPrefix")}
              <code className="font-mono text-destructive bg-destructive/5 px-1 py-0.5 rounded">{clearKey}</code>
              {t("monitor.cache.confirm.clearDescSuffix")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.actions.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90"
              onClick={() => clearKey && clearMutation.mutate(clearKey)}
            >
              {t("monitor.cache.confirm.clearConfirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
    </TooltipProvider>
  )
}
