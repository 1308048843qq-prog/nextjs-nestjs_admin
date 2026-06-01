"use client"

import { useState, useCallback } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { sysAccessLogApi } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Trash2, Search, RotateCcw, Activity, CheckCircle, XCircle, Clock } from "lucide-react"
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table"
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select"
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { TablePagination } from "@/components/table-pagination"
import {
  ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig,
} from "@/components/ui/chart"
import { Bar, BarChart, CartesianGrid, XAxis, Pie, PieChart, Cell, Legend } from "recharts"
import { useCurrentPageMeta } from "@/hooks/use-current-page-meta"
import { SectionPageLayout } from "@/components/layout/components/section-page-layout"
import { DateTimePicker } from "@/components/ui/date-time-picker"

function formatCostTime(n: number): string {
  if (n < 1024) return `${n}ms`
  return `${(n / 1000).toFixed(2)}s`
}

export default function ApiAccessLogPage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { icon: PageIcon, title: pageTitle } = useCurrentPageMeta()

  const [queryParams, setQueryParams] = useState({ page: 1, pageSize: 10 })
  const [searchForm, setSearchForm] = useState({
    apiPath: "", method: "", success: "", startTime: "", endTime: "",
  })
  const [cleanOpen, setCleanOpen] = useState(false)

  const { data: stats } = useQuery({
    queryKey: ["access-log-stats"],
    queryFn: () => sysAccessLogApi.stats(),
    refetchInterval: 10000,
  })

  const { data: result, isLoading } = useQuery({
    queryKey: ["access-logs", queryParams, searchForm],
    queryFn: () => {
      const params: Record<string, unknown> = { ...queryParams }
      if (searchForm.apiPath) params.apiPath = searchForm.apiPath
      if (searchForm.method && searchForm.method !== "all") params.method = searchForm.method
      if (searchForm.success && searchForm.success !== "all") params.success = Number(searchForm.success)
      if (searchForm.startTime) params.startTime = searchForm.startTime
      if (searchForm.endTime) params.endTime = searchForm.endTime
      return sysAccessLogApi.list(params)
    },
  })

  const items = result?.items || []
  const total = result?.total || 0

  const cleanMutation = useMutation({
    mutationFn: () => sysAccessLogApi.clean(),
    onSuccess: () => {
      toast.success(t("monitor.accessLog.cleanSuccess"))
      setCleanOpen(false)
      queryClient.invalidateQueries({ queryKey: ["access-logs"] })
      queryClient.invalidateQueries({ queryKey: ["access-log-stats"] })
    },
    onError: () => toast.error(t("common.actionFail")),
  })

  const handleSearch = useCallback(() => {
    setQueryParams((p) => ({ ...p, page: 1 }))
  }, [])

  const handleReset = useCallback(() => {
    setSearchForm({ apiPath: "", method: "", success: "", startTime: "", endTime: "" })
    setQueryParams({ page: 1, pageSize: 10 })
  }, [])

  const methodColor = (m: string) => {
    switch (m) {
      case "GET": return "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
      case "POST": return "bg-sky-500/10 text-sky-600 border-sky-500/20"
      case "PUT": return "bg-amber-500/10 text-amber-600 border-amber-500/20"
      case "PATCH": return "bg-purple-500/10 text-purple-600 border-purple-500/20"
      case "DELETE": return "bg-red-500/10 text-red-600 border-red-500/20"
      case "OPTIONS": return "bg-slate-500/10 text-slate-600 border-slate-500/20"
      case "HEAD": return "bg-zinc-500/10 text-zinc-600 border-zinc-500/20"
      default: return "bg-slate-500/10 text-slate-600 border-slate-500/20"
    }
  }

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title icon={PageIcon}>{pageTitle}</SectionPageLayout.Title>
      <SectionPageLayout.Actions>
        <Button variant="destructive" size="sm" onClick={() => setCleanOpen(true)}>
          <Trash2 className="mr-1.5 h-4 w-4" />
          {t("monitor.accessLog.clean")}
        </Button>
      </SectionPageLayout.Actions>
      <SectionPageLayout.Content>
        <div className="space-y-6">
          {/* 统计卡片 */}
          <div className="grid gap-4 md:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{t("monitor.accessLog.totalRequests")}</CardTitle>
                <Activity className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stats?.totalCount?.toLocaleString() ?? "-"}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{t("monitor.accessLog.successRate")}</CardTitle>
                <CheckCircle className="h-4 w-4 text-emerald-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-emerald-600">
                  {stats?.successRate !== undefined ? `${stats.successRate}%` : "-"}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{t("monitor.accessLog.failCount")}</CardTitle>
                <XCircle className="h-4 w-4 text-red-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-red-600">{stats?.failCount ?? "-"}</div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">{t("monitor.accessLog.avgCostTime")}</CardTitle>
                <Clock className="h-4 w-4 text-amber-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-amber-600">
                  {stats?.avgCostTime !== undefined ? `${Math.round(stats.avgCostTime)}ms` : "-"}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* 图表区域 */}
          {stats && (
            <div className="grid gap-4 lg:grid-cols-3">
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-base">{t("monitor.accessLog.methodDistribution")}</CardTitle></CardHeader>
                <CardContent>
                  {(() => {
                    const COLORS = { GET: "#10b981", POST: "#0ea5e9", PUT: "#f59e0b", PATCH: "#8b5cf6", DELETE: "#ef4444", OPTIONS: "#6b7280", HEAD: "#a1a1aa" }
                    const methodData = (stats.methodDistribution || []).map((m: { name: string; value: number }) => ({ name: m.name, value: m.value }))
                    const methodConfig: ChartConfig = {}
                    methodData.forEach((m: { name: string }) => {
                      methodConfig[m.name] = { label: m.name, color: (COLORS as Record<string, string>)[m.name] || "#6b7280" }
                    })
                    return (
                      <ChartContainer config={methodConfig} className="h-[220px] w-full">
                        <PieChart>
                          <ChartTooltip content={<ChartTooltipContent />} />
                          <Pie data={methodData} dataKey="value" nameKey="name" cx="50%" cy="40%" outerRadius="70%" innerRadius="45%" paddingAngle={2} strokeWidth={0}>
                            {methodData.map((d: { name: string }, i: number) => (
                              <Cell key={i} fill={(COLORS as Record<string, string>)[d.name] || "#6b7280"} />
                            ))}
                          </Pie>
                          <Legend layout="horizontal" verticalAlign="bottom" align="center" iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, paddingTop: 10 }} />
                        </PieChart>
                      </ChartContainer>
                    )
                  })()}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-base">{t("monitor.accessLog.topPaths")}</CardTitle></CardHeader>
                <CardContent>
                  {(() => {
                    const PIE_COLORS = ["#3b82f6","#10b981","#f59e0b","#ef4444","#8b5cf6","#ec4899","#06b6d4","#84cc16","#f97316","#6366f1"]
                    const pathData = (stats.topPaths || []).map((p: { name: string; value: number }) => ({
                      name: p.name.length > 30 ? p.name.slice(0, 30) + "..." : p.name, value: p.value,
                    }))
                    const pathConfig: ChartConfig = {}
                    pathData.forEach((p: { name: string }, i: number) => {
                      pathConfig[p.name] = { label: p.name, color: PIE_COLORS[i % PIE_COLORS.length] }
                    })
                    return (
                      <ChartContainer config={pathConfig} className="h-[220px] w-full">
                        <PieChart>
                          <ChartTooltip content={<ChartTooltipContent />} />
                          <Pie data={pathData} dataKey="value" nameKey="name" cx="50%" cy="40%" outerRadius="70%" innerRadius="45%" paddingAngle={2} strokeWidth={0}>
                            {pathData.map((_: unknown, i: number) => (
                              <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                            ))}
                          </Pie>
                          <Legend layout="horizontal" verticalAlign="bottom" align="center" iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 9, paddingTop: 10, maxHeight: 45, overflowY: "auto" }} />
                        </PieChart>
                      </ChartContainer>
                    )
                  })()}
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-base">{t("monitor.accessLog.dailyTrend")}</CardTitle></CardHeader>
                <CardContent>
                  <ChartContainer config={{ count: { label: t("monitor.accessLog.requestCount"), color: "#3b82f6" } }} className="h-[220px] w-full">
                    <BarChart data={stats.dailyTrend || []} margin={{ left: 12, right: 12 }}>
                      <CartesianGrid vertical={false} />
                      <XAxis dataKey="date" tickLine={false} axisLine={false} tickMargin={8} tickFormatter={(v: string) => typeof v === "string" && v.length >= 10 ? v.slice(5) : v} />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar dataKey="count" fill="var(--color-count)" radius={4} />
                      <Legend verticalAlign="bottom" align="center" iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11, paddingTop: 10 }} />
                    </BarChart>
                  </ChartContainer>
                </CardContent>
              </Card>
            </div>
          )}

          {/* 搜索 */}
          <div className="bg-card flex flex-wrap items-center gap-4 rounded-lg border p-4">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium shrink-0">{t("monitor.accessLog.fields.apiPath")}:</span>
              <Input placeholder={t("monitor.accessLog.placeholder.apiPath")} value={searchForm.apiPath} onChange={(e) => setSearchForm((p) => ({ ...p, apiPath: e.target.value }))} onKeyDown={(e) => e.key === "Enter" && handleSearch()} className="h-9 w-48" />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium shrink-0">{t("monitor.accessLog.fields.method")}:</span>
              <Select value={searchForm.method} onValueChange={(v) => setSearchForm((p) => ({ ...p, method: v ?? "" }))}>
                <SelectTrigger className="h-9 w-28"><SelectValue placeholder={t("common.all")} /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("common.all")}</SelectItem>
                  <SelectItem value="GET">GET</SelectItem>
                  <SelectItem value="POST">POST</SelectItem>
                  <SelectItem value="PUT">PUT</SelectItem>
                  <SelectItem value="PATCH">PATCH</SelectItem>
                  <SelectItem value="DELETE">DELETE</SelectItem>
                  <SelectItem value="OPTIONS">OPTIONS</SelectItem>
                  <SelectItem value="HEAD">HEAD</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium shrink-0">{t("monitor.accessLog.fields.result")}:</span>
              <Select value={searchForm.success} onValueChange={(v) => setSearchForm((p) => ({ ...p, success: v ?? "" }))}>
                <SelectTrigger className="h-9 w-28"><SelectValue placeholder={t("common.all")} /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("common.all")}</SelectItem>
                  <SelectItem value="1">{t("monitor.accessLog.statusOk")}</SelectItem>
                  <SelectItem value="0">{t("monitor.accessLog.statusFail")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium shrink-0">{t("monitor.accessLog.fields.timeRange")}:</span>
              <DateTimePicker value={searchForm.startTime} onChange={(val) => setSearchForm((p) => ({ ...p, startTime: val }))} className="w-44" placeholder={t("monitor.accessLog.placeholder.startTime")} />
              <span className="text-xs text-muted-foreground">{t("common.to")}</span>
              <DateTimePicker value={searchForm.endTime} onChange={(val) => setSearchForm((p) => ({ ...p, endTime: val }))} className="w-44" placeholder={t("monitor.accessLog.placeholder.endTime")} />
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" onClick={handleSearch} className="h-9">
                <Search className="mr-1 h-3.5 w-3.5" />{t("common.actions.search")}
              </Button>
              <Button size="sm" variant="outline" onClick={handleReset} className="h-9">
                <RotateCcw className="mr-1 h-3.5 w-3.5" />{t("common.actions.reset")}
              </Button>
            </div>
          </div>

          {/* 列表 */}
          <div className="rounded-lg border bg-card">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-center w-[70px]">#</TableHead>
                  <TableHead className="text-center w-[80px]">{t("monitor.accessLog.fields.method")}</TableHead>
                  <TableHead>{t("monitor.accessLog.fields.apiPath")}</TableHead>
                  <TableHead className="text-center w-[80px]">{t("monitor.accessLog.fields.statusCode")}</TableHead>
                  <TableHead className="text-center w-[70px]">{t("monitor.accessLog.fields.result")}</TableHead>
                  <TableHead className="text-center w-[90px]">{t("monitor.accessLog.fields.costTime")}</TableHead>
                  <TableHead className="text-center w-[110px]">{t("monitor.accessLog.fields.ip")}</TableHead>
                  <TableHead className="text-center w-[150px]">{t("monitor.accessLog.fields.requestTime")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow><TableCell colSpan={8} className="text-muted-foreground h-32 text-center">{t("common.loading")}</TableCell></TableRow>
                ) : items.length === 0 ? (
                  <TableRow><TableCell colSpan={8} className="text-muted-foreground h-32 text-center">{t("common.noData")}</TableCell></TableRow>
                ) : (
                  items.map((item: any, idx: number) => (
                    <TableRow key={item.id} className="hover:bg-muted/50 transition-colors">
                      <TableCell className="text-center text-xs">{(queryParams.page - 1) * queryParams.pageSize + idx + 1}</TableCell>
                      <TableCell className="text-center"><Badge variant="outline" className={methodColor(item.method)}>{item.method}</Badge></TableCell>
                      <TableCell className="max-w-xs truncate text-sm font-mono">{item.apiPath}</TableCell>
                      <TableCell className="text-center text-sm">{item.statusCode}</TableCell>
                      <TableCell className="text-center">
                        <Badge variant={item.success === 1 ? "default" : "destructive"} className={item.success === 1 ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" : ""}>
                          {item.success === 1 ? t("monitor.accessLog.statusOk") : t("monitor.accessLog.statusFail")}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center text-xs">{formatCostTime(Number(item.costTime))}</TableCell>
                      <TableCell className="text-center text-xs text-muted-foreground">{item.ip}</TableCell>
                      <TableCell className="text-center text-xs text-muted-foreground">{item.startTime ? new Date(item.startTime).toLocaleString("zh-CN") : "-"}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
            {total > 0 && (
              <TablePagination page={queryParams.page} pageSize={queryParams.pageSize} total={total} onPageChange={(page) => setQueryParams((p) => ({ ...p, page }))} />
            )}
          </div>

          <AlertDialog open={cleanOpen} onOpenChange={setCleanOpen}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t("monitor.accessLog.clean")}</AlertDialogTitle>
                <AlertDialogDescription>{t("monitor.accessLog.cleanConfirm")}</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t("common.actions.cancel")}</AlertDialogCancel>
                <AlertDialogAction className="bg-destructive hover:bg-destructive/90" onClick={() => cleanMutation.mutate()} disabled={cleanMutation.isPending}>
                  {cleanMutation.isPending ? t("common.loading") : t("common.actions.confirm")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
