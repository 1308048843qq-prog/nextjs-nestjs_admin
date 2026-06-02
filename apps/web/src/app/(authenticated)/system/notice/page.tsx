"use client"

import { useState, useCallback } from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { sysNoticeApi, sysUserApi, sysDeptApi } from "@/lib/api"
import { useCurrentPageMeta } from "@/hooks/use-current-page-meta"
import { SectionPageLayout } from "@/components/layout/components/section-page-layout"
import type { SysNotice } from "@/types/system"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Plus, Search, RotateCcw } from "lucide-react"
import { NoticeTable } from "./components/notice-table"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog"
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { TablePagination } from "@/components/table-pagination"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"

interface NoticeFormData {
  title: string
  content: string
  noticeType: number
  targetType: number
  targetIds: number[]
  status: number
  channels: string[]
}

const defaultFormData: NoticeFormData = {
  title: "",
  content: "",
  noticeType: 1,
  targetType: 3,
  targetIds: [],
  status: 0,
  channels: ["station"],
}

export default function NoticeManagementPage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()

  // 状态
  const [queryParams, setQueryParams] = useState({
    page: 1,
    pageSize: 10,
  })
  const [searchForm, setSearchForm] = useState({
    title: "",
    noticeType: "",
    status: "",
  })

  const [formOpen, setFormOpen] = useState(false)
  const [editingNotice, setEditingNotice] = useState<SysNotice | null>(null)
  const [formData, setFormData] = useState<NoticeFormData>(defaultFormData)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deletingNotice, setDeletingNotice] = useState<SysNotice | null>(null)

  // 推送审计日志状态
  const [logsDialogOpen, setLogsDialogOpen] = useState(false)
  const [selectedLogsNotice, setSelectedLogsNotice] = useState<SysNotice | null>(null)
  const [logsParams, setLogsParams] = useState({ page: 1, pageSize: 5 })

  // 1. 获取通知公告分页列表
  const { data: result, isLoading } = useQuery({
    queryKey: ["sys-notices", queryParams, searchForm],
    queryFn: () => {
      const params: Record<string, unknown> = { ...queryParams }
      if (searchForm.title) params.title = searchForm.title
      if (searchForm.noticeType && searchForm.noticeType !== "all") {
        params.noticeType = Number(searchForm.noticeType)
      }
      if (searchForm.status && searchForm.status !== "all") {
        params.status = Number(searchForm.status)
      }
      return sysNoticeApi.list(params)
    },
  })

  const items: SysNotice[] = result?.items || result?.data?.items || []
  const total = result?.total || result?.data?.total || 0

  // 2. 获取用于选择的部门列表和用户列表（当选择特定对象时使用）
  const { data: deptsData } = useQuery({
    queryKey: ["sys-depts-all"],
    queryFn: () => sysDeptApi.list(),
    enabled: formOpen && formData.targetType === 2,
  })
  const depts = deptsData?.data || deptsData || []

  const { data: usersData } = useQuery({
    queryKey: ["sys-users-all"],
    queryFn: () => sysUserApi.list({ page: 1, pageSize: 100 }),
    enabled: formOpen && formData.targetType === 1,
  })
  const users = usersData?.items || usersData?.data?.items || []

  // 3. Mutations
  const createMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => sysNoticeApi.create(data),
    onSuccess: () => {
      toast.success(t("system.notice.msg.createSuccess"))
      setFormOpen(false)
      queryClient.invalidateQueries({ queryKey: ["sys-notices"] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.createFail")),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Record<string, unknown> }) =>
      sysNoticeApi.update(id, data),
    onSuccess: () => {
      toast.success(t("system.notice.msg.updateSuccess"))
      setFormOpen(false)
      setEditingNotice(null)
      queryClient.invalidateQueries({ queryKey: ["sys-notices"] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.updateFail")),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => sysNoticeApi.remove(id),
    onSuccess: () => {
      toast.success(t("common.deleteSuccess"))
      setDeleteDialogOpen(false)
      queryClient.invalidateQueries({ queryKey: ["sys-notices"] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.deleteFail")),
  })

  const publishMutation = useMutation({
    mutationFn: (id: number) => sysNoticeApi.publish(id),
    onSuccess: () => {
      toast.success(t("system.notice.msg.publishSuccess"))
      queryClient.invalidateQueries({ queryKey: ["sys-notices"] })
      // 顺便让顶部的收件箱红点和未读数更新
      queryClient.invalidateQueries({ queryKey: ["unread-notice-count"] })
      queryClient.invalidateQueries({ queryKey: ["my-notices"] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("system.notice.msg.publishFail")),
  })

  // 4. 推送审计与重试
  const { data: logsResult, isLoading: isLogsLoading } = useQuery({
    queryKey: ["sys-notice-logs", selectedLogsNotice?.id, logsParams],
    queryFn: () => {
      if (!selectedLogsNotice) return null
      return sysNoticeApi.sendLogs(selectedLogsNotice.id, logsParams)
    },
    enabled: !!selectedLogsNotice && logsDialogOpen,
  })
  const logsList = logsResult?.items || logsResult?.data?.items || []
  const logsTotal = logsResult?.total || logsResult?.data?.total || 0

  const retryMutation = useMutation({
    mutationFn: (id: number) => sysNoticeApi.retry(id),
    onSuccess: () => {
      toast.success(t("system.notice.msg.retrySuccess"))
      queryClient.invalidateQueries({ queryKey: ["sys-notices"] })
      queryClient.invalidateQueries({ queryKey: ["sys-notice-logs", selectedLogsNotice?.id] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("system.notice.msg.retryFail")),
  })

  // 行动处理器
  const handleSearch = useCallback(() => {
    setQueryParams((p) => ({ ...p, page: 1 }))
  }, [])

  const handleReset = useCallback(() => {
    setSearchForm({ title: "", noticeType: "", status: "" })
    setQueryParams({ page: 1, pageSize: 10 })
  }, [])

  const handleAdd = useCallback(() => {
    setEditingNotice(null)
    setFormData(defaultFormData)
    setFormOpen(true)
  }, [])

  const handleEdit = useCallback((notice: SysNotice) => {
    setEditingNotice(notice)
    let parsedTargetIds: number[] = []
    try {
      parsedTargetIds = JSON.parse(notice.targetIds || "[]")
    } catch {
      // ignore
    }
    let parsedChannels: string[] = ["station"]
    try {
      if (notice.channels) parsedChannels = JSON.parse(notice.channels)
    } catch {
      // ignore
    }
    setFormData({
      title: notice.title,
      content: notice.content || "",
      noticeType: notice.noticeType,
      targetType: notice.targetType,
      targetIds: parsedTargetIds,
      status: notice.status,
      channels: parsedChannels,
    })
    setFormOpen(true)
  }, [])

  const handleSubmit = useCallback(() => {
    if (!formData.title) {
      toast.error(t("system.notice.validation.titleRequired"))
      return
    }

    const data: Record<string, unknown> = {
      title: formData.title,
      content: formData.content,
      noticeType: formData.noticeType,
      targetType: formData.targetType,
      targetIds: formData.targetIds,
      status: formData.status,
      channels: formData.channels,
    }

    if (editingNotice) {
      updateMutation.mutate({ id: editingNotice.id, data })
    } else {
      createMutation.mutate(data)
    }
  }, [formData, editingNotice, createMutation, updateMutation, t])

  const toggleTargetId = (id: number) => {
    setFormData((prev) => {
      const idx = prev.targetIds.indexOf(id)
      if (idx > -1) {
        return { ...prev, targetIds: prev.targetIds.filter((x) => x !== id) }
      } else {
        return { ...prev, targetIds: [...prev.targetIds, id] }
      }
    })
  }

  const { icon: PageIcon, title: pageTitle } = useCurrentPageMeta()

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title icon={PageIcon}>{pageTitle}</SectionPageLayout.Title>
      <SectionPageLayout.Actions>
        <Button onClick={handleAdd} size="sm">
          <Plus className="mr-1.5 h-4 w-4" />
          {t("system.notice.actions.create")}
        </Button>
      </SectionPageLayout.Actions>
      <SectionPageLayout.Content>
        <div className="space-y-4">
          {/* 搜索 */}
          <div className="bg-card flex flex-wrap items-center gap-4 rounded-lg border p-4">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium shrink-0">{t("system.notice.fields.title")}:</span>
              <Input
                placeholder={t("system.notice.placeholder.titleSearch")}
                value={searchForm.title}
                onChange={(e) =>
                  setSearchForm((p) => ({ ...p, title: e.target.value }))
                }
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                className="h-9 w-48"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium shrink-0">{t("system.notice.fields.type")}:</span>
              <Select
                value={searchForm.noticeType}
                onValueChange={(v) =>
                  setSearchForm((p) => ({ ...p, noticeType: v ?? "" }))
                }
              >
                <SelectTrigger className="h-9 w-32">
                  <SelectValue placeholder={t("common.status.all")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("common.status.all")}</SelectItem>
                  <SelectItem value="1">{t("system.notice.type.notice")}</SelectItem>
                  <SelectItem value="2">{t("system.notice.type.announcement")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium shrink-0">{t("system.notice.fields.status")}:</span>
              <Select
                value={searchForm.status}
                onValueChange={(v) =>
                  setSearchForm((p) => ({ ...p, status: v ?? "" }))
                }
              >
                <SelectTrigger className="h-9 w-32">
                  <SelectValue placeholder={t("common.status.all")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("common.status.all")}</SelectItem>
                  <SelectItem value="1">{t("system.notice.status.published")}</SelectItem>
                  <SelectItem value="0">{t("system.notice.status.draft")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" onClick={handleSearch} className="h-9">
                <Search className="mr-1 h-3.5 w-3.5" />
                {t("common.actions.search")}
              </Button>
              <Button size="sm" variant="outline" onClick={handleReset} className="h-9">
                <RotateCcw className="mr-1 h-3.5 w-3.5" />
                {t("common.actions.reset")}
              </Button>
            </div>
          </div>

          {/* 列表 */}
          <NoticeTable
            items={items}
            total={total}
            isLoading={isLoading}
            queryParams={queryParams}
            setQueryParams={setQueryParams}
            onEdit={handleEdit}
            onDelete={(notice) => {
              setDeletingNotice(notice)
              setDeleteDialogOpen(true)
            }}
            onPublish={(id) => publishMutation.mutate(id)}
            onShowLogs={(notice) => {
              setSelectedLogsNotice(notice)
              setLogsParams({ page: 1, pageSize: 5 })
              setLogsDialogOpen(true)
            }}
            onRetry={(notice) => {
              retryMutation.mutate(notice.id)
            }}
          />
        </div>

        {/* 弹窗创建/编辑 */}
        <Dialog open={formOpen} onOpenChange={setFormOpen}>
          <DialogContent className="sm:max-w-[550px]">
            <DialogHeader>
              <DialogTitle>
                {editingNotice ? t("system.notice.actions.edit") : t("system.notice.actions.create")}
              </DialogTitle>
              <DialogDescription>{t("system.notice.actions.desc")}</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>{t("system.notice.fields.title")} <span className="text-destructive">*</span></Label>
                  <Input
                    value={formData.title}
                    onChange={(e) => setFormData((p) => ({ ...p, title: e.target.value }))}
                    placeholder={t("system.notice.placeholder.title")}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("system.notice.fields.type")}</Label>
                  <Select
                    value={String(formData.noticeType)}
                    onValueChange={(v) => setFormData((p) => ({ ...p, noticeType: Number(v) }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="1">{t("system.notice.type.notice")}</SelectItem>
                      <SelectItem value="2">{t("system.notice.type.announcement")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>{t("system.notice.fields.target")}</Label>
                  <Select
                    value={String(formData.targetType)}
                    onValueChange={(v) => setFormData((p) => ({ ...p, targetType: Number(v), targetIds: [] }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="3">{t("system.notice.target.all")}</SelectItem>
                      <SelectItem value="2">{t("system.notice.target.dept")}</SelectItem>
                      <SelectItem value="1">{t("system.notice.target.user")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>{t("system.notice.fields.directPublish")}</Label>
                  <div className="flex items-center gap-3 pt-2">
                    <Switch
                      checked={formData.status === 1}
                      onCheckedChange={(c) => setFormData((p) => ({ ...p, status: c ? 1 : 0 }))}
                    />
                    <span className="text-sm">{formData.status === 1 ? t("common.yes") : t("system.notice.status.draft")}</span>
                  </div>
                </div>
              </div>

              {/* 当选择按部门时，显示部门 Checkbox 组 */}
              {formData.targetType === 2 && (
                <div className="space-y-1.5 border rounded-lg p-3 max-h-36 overflow-auto">
                  <Label className="mb-1 block">{t("system.notice.fields.selectDept")}</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {depts.map((d: any) => (
                      <label key={d.id} className="flex items-center gap-2 text-sm cursor-pointer hover:bg-muted p-1 rounded">
                        <Checkbox
                          checked={formData.targetIds.includes(d.id)}
                          onCheckedChange={() => toggleTargetId(d.id)}
                        />
                        {d.deptName}
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* 当选择指定用户时，显示用户 Checkbox 组 */}
              {formData.targetType === 1 && (
                <div className="space-y-1.5 border rounded-lg p-3 max-h-36 overflow-auto">
                  <Label className="mb-1 block">{t("system.notice.fields.selectUser")}</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {users.map((u: any) => (
                      <label key={u.id} className="flex items-center gap-2 text-sm cursor-pointer hover:bg-muted p-1 rounded">
                        <Checkbox
                          checked={formData.targetIds.includes(u.id)}
                          onCheckedChange={() => toggleTargetId(u.id)}
                        />
                        {u.nickname || u.username}
                      </label>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <Label>{t("system.notice.fields.channels")}</Label>
                <div className="flex items-center gap-4 pt-1">
                  <label className="flex items-center gap-1.5 text-sm cursor-pointer">
                    <Checkbox
                      checked={formData.channels.includes("station")}
                      onCheckedChange={(c) => {
                        setFormData((prev) => {
                          const channels = c
                            ? [...prev.channels, "station"]
                            : prev.channels.filter((x) => x !== "station")
                          return { ...prev, channels }
                        })
                      }}
                    />
                    {t("system.notice.channels.station")}
                  </label>
                  <label className="flex items-center gap-1.5 text-sm cursor-pointer">
                    <Checkbox
                      checked={formData.channels.includes("email")}
                      onCheckedChange={(c) => {
                        setFormData((prev) => {
                          const channels = c
                            ? [...prev.channels, "email"]
                            : prev.channels.filter((x) => x !== "email")
                          return { ...prev, channels }
                        })
                      }}
                    />
                    {t("system.notice.channels.email")}
                  </label>
                  <label className="flex items-center gap-1.5 text-sm cursor-pointer">
                    <Checkbox
                      checked={formData.channels.includes("sms")}
                      onCheckedChange={(c) => {
                        setFormData((prev) => {
                          const channels = c
                            ? [...prev.channels, "sms"]
                            : prev.channels.filter((x) => x !== "sms")
                          return { ...prev, channels }
                        })
                      }}
                    />
                    {t("system.notice.channels.sms")}
                  </label>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>{t("system.notice.fields.content")}</Label>
                <Textarea
                  value={formData.content}
                  onChange={(e) => setFormData((p) => ({ ...p, content: e.target.value }))}
                  placeholder={t("system.notice.placeholder.content")}
                  rows={5}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setFormOpen(false)}>
                {t("common.actions.cancel")}
              </Button>
              <Button onClick={handleSubmit} disabled={createMutation.isPending || updateMutation.isPending}>
                {createMutation.isPending || updateMutation.isPending ? t("common.saving") : t("common.actions.save")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* 删除确认 AlertDialog */}
        <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("common.confirmDeleteTitle")}</AlertDialogTitle>
              <AlertDialogDescription>
                {t("system.notice.confirm.delete")}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("common.actions.cancel")}</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive hover:bg-destructive/90"
                onClick={() => deletingNotice && deleteMutation.mutate(deletingNotice.id)}
                disabled={deleteMutation.isPending}
              >
                {deleteMutation.isPending ? t("common.deleting") : t("common.confirmDeleteTitle")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* 推送审计 Dialog */}
        <Dialog open={logsDialogOpen} onOpenChange={setLogsDialogOpen}>
          <DialogContent className="sm:max-w-[650px]">
            <DialogHeader>
              <DialogTitle>{t("system.notice.logs.title")} - {selectedLogsNotice?.title}</DialogTitle>
              <DialogDescription>{t("system.notice.logs.desc")}</DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <div className="rounded-lg border bg-card overflow-hidden">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="text-center">{t("system.notice.logs.channel")}</TableHead>
                      <TableHead className="text-center">{t("system.notice.logs.status")}</TableHead>
                      <TableHead className="text-center">{t("system.notice.logs.targetCount")}</TableHead>
                      <TableHead className="text-center">{t("system.notice.logs.successCount")}</TableHead>
                      <TableHead className="text-center">{t("system.notice.logs.sendTime")}</TableHead>
                      <TableHead className="text-center">{t("common.actions.action")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLogsLoading ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-muted-foreground h-24 text-center">
                          {t("common.loading")}
                        </TableCell>
                      </TableRow>
                    ) : logsList.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-muted-foreground h-24 text-center">
                          {t("common.noData")}
                        </TableCell>
                      </TableRow>
                    ) : (
                      logsList.flatMap((log: any) => {
                        const rows = [
                          <TableRow key={log.id} className="hover:bg-muted/50 transition-colors">
                            <TableCell className="text-center font-medium">
                              {log.channel === "station" && t("system.notice.channels.station")}
                              {log.channel === "email" && t("system.notice.channels.email")}
                              {log.channel === "sms" && t("system.notice.channels.sms")}
                              {log.channel !== "station" && log.channel !== "email" && log.channel !== "sms" && log.channel}
                            </TableCell>
                            <TableCell className="text-center">
                              <Badge
                                variant={log.status === 1 ? "default" : "destructive"}
                                className={log.status === 1 ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" : ""}
                              >
                                {log.status === 1 ? t("common.status.success") : t("common.status.fail")}
                              </Badge>
                            </TableCell>
                            <TableCell className="text-center">{t("system.notice.logs.personCount", { count: log.targetCount })}</TableCell>
                            <TableCell className="text-center text-emerald-600">{t("system.notice.logs.personCount", { count: log.successCount })}</TableCell>
                            <TableCell className="text-center text-xs text-muted-foreground">
                              {log.sendTime ? new Date(log.sendTime).toLocaleString("zh-CN") : "-"}
                            </TableCell>
                            <TableCell className="text-center">
                              {log.status !== 1 && selectedLogsNotice && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => retryMutation.mutate(selectedLogsNotice.id)}
                                  disabled={retryMutation.isPending}
                                  className="h-7 px-2 text-primary hover:text-primary-foreground hover:bg-primary"
                                >
                                  {retryMutation.isPending ? t("common.saving") : t("common.actions.retry")}
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        ];
                        if (log.status !== 1 && log.errorMsg) {
                          rows.push(
                            <TableRow key={`${log.id}-err`} className="bg-destructive/5">
                              <TableCell colSpan={6} className="text-xs text-destructive px-4 py-1.5 text-left font-mono break-all">
                                {t("system.notice.logs.errorMsg")}: {log.errorMsg}
                              </TableCell>
                            </TableRow>
                          );
                        }
                        return rows;
                      })
                    )}
                  </TableBody>
                </Table>
                {logsTotal > 0 && (
                  <TablePagination
                    page={logsParams.page}
                    pageSize={logsParams.pageSize}
                    total={logsTotal}
                    onPageChange={(page) => setLogsParams((p) => ({ ...p, page }))}
                    onPageSizeChange={(pageSize) => setLogsParams((p) => ({ ...p, pageSize, page: 1 }))}
                  />
                )}
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setLogsDialogOpen(false)}>
                {t("common.actions.close")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
