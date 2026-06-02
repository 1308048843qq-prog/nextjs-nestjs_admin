"use client"

import { useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { projectTaskApi } from "@/lib/api"
import { useCurrentPageMeta } from "@/hooks/use-current-page-meta"
import { useDict } from "@/hooks/use-dict"
import { SectionPageLayout } from "@/components/layout/components/section-page-layout"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { TablePagination } from "@/components/table-pagination"
import { ListChecks, Loader2, CheckCircle2, AlertTriangle } from "lucide-react"
import type { ProjectTask, MyTaskStats, MyTaskQueryParams } from "@/types/project"

const TASK_STATUS_VARIANT: Record<number, string> = {
  0: "bg-muted text-muted-foreground border-transparent",
  1: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  2: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  3: "bg-zinc-500/10 text-zinc-600 border-zinc-500/20",
}

export default function MyTasksPage() {
  const { t } = useTranslation()
  const router = useRouter()
  const queryClient = useQueryClient()
  const { dict: statusDict, getLabel: statusLabel } = useDict("task_status")
  const { getLabel: priorityLabel } = useDict("project_priority")

  const [queryParams, setQueryParams] = useState<MyTaskQueryParams>({ page: 1, pageSize: 10 })
  const [status, setStatus] = useState<string>("")

  const { data: stats } = useQuery<MyTaskStats>({
    queryKey: ["my-task-stats"],
    queryFn: () => projectTaskApi.myStats(),
  })

  const { data: result } = useQuery({
    queryKey: ["my-tasks", queryParams, status],
    queryFn: () => {
      const params: Record<string, unknown> = { ...queryParams }
      if (status && status !== "all") params.status = Number(status)
      return projectTaskApi.myTasks(params)
    },
  })

  const items: ProjectTask[] = result?.items || []
  const total: number = result?.total || 0

  const changeStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: number }) =>
      projectTaskApi.changeStatus(id, status),
    onSuccess: () => {
      toast.success(t("project.msg.taskStatusUpdated"))
      queryClient.invalidateQueries({ queryKey: ["my-tasks"] })
      queryClient.invalidateQueries({ queryKey: ["my-task-stats"] })
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.updateFail")),
  })

  const handleFilter = useCallback((v: string | null) => {
    setStatus(v ?? "")
    setQueryParams((p) => ({ ...p, page: 1 }))
  }, [])

  const { icon: PageIcon, title: pageTitle } = useCurrentPageMeta()

  const statCards = [
    { key: "pending", label: t("project.taskStat.pending"), value: stats?.pending ?? 0, icon: ListChecks, color: "text-muted-foreground" },
    { key: "doing", label: t("project.taskStat.doing"), value: stats?.doing ?? 0, icon: Loader2, color: "text-blue-600" },
    { key: "done", label: t("project.taskStat.done"), value: stats?.done ?? 0, icon: CheckCircle2, color: "text-emerald-600" },
    { key: "overdue", label: t("project.taskStat.overdue"), value: stats?.overdue ?? 0, icon: AlertTriangle, color: "text-red-600" },
  ]

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title icon={PageIcon}>{pageTitle}</SectionPageLayout.Title>
      <SectionPageLayout.Content>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {statCards.map((c) => {
              const Icon = c.icon
              return (
                <Card key={c.key} className="flex flex-row items-center justify-between p-4">
                  <div>
                    <p className="text-sm text-muted-foreground">{c.label}</p>
                    <p className="text-2xl font-bold">{c.value}</p>
                  </div>
                  <Icon className={`h-8 w-8 ${c.color}`} />
                </Card>
              )
            })}
          </div>

          <div className="bg-card flex items-center gap-2 rounded-lg border p-4">
            <span className="text-sm font-medium">{t("project.fields.taskStatus")}:</span>
            <Select value={status} onValueChange={handleFilter}>
              <SelectTrigger className="h-9 w-40">
                <SelectValue placeholder={t("common.status.all")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("common.status.all")}</SelectItem>
                {statusDict.map((d) => (
                  <SelectItem key={d.dictValue} value={d.dictValue}>
                    {t(d.dictLabel)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("project.fields.taskTitle")}</TableHead>
                  <TableHead>{t("project.fields.projectName")}</TableHead>
                  <TableHead>{t("project.fields.stageName")}</TableHead>
                  <TableHead className="text-center">{t("project.fields.priority")}</TableHead>
                  <TableHead className="text-center">{t("project.fields.taskStatus")}</TableHead>
                  <TableHead>{t("project.fields.dueDate")}</TableHead>
                  <TableHead className="text-center">{t("common.operation")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.length ? (
                  items.map((task) => (
                    <TableRow key={task.id}>
                      <TableCell>
                        <button
                          type="button"
                          className="text-primary hover:underline text-left"
                          onClick={() => router.push(`/project/detail?id=${task.projectId}`)}
                        >
                          {task.title}
                        </button>
                      </TableCell>
                      <TableCell>{task.projectName || "-"}</TableCell>
                      <TableCell>{task.stageName || "-"}</TableCell>
                      <TableCell className="text-center">{priorityLabel(task.priority)}</TableCell>
                      <TableCell className="text-center">
                        <Badge className={`text-xs ${TASK_STATUS_VARIANT[task.status] ?? ""}`}>
                          {statusLabel(task.status)}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {task.dueDate ? new Date(task.dueDate).toLocaleDateString("zh-CN") : "-"}
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-1">
                          {task.status !== 1 && task.status !== 2 && (
                            <Button variant="ghost" size="sm" className="h-7"
                              onClick={() => changeStatusMutation.mutate({ id: task.id, status: 1 })}>
                              {t("project.taskAction.start")}
                            </Button>
                          )}
                          {task.status !== 2 && (
                            <Button variant="ghost" size="sm" className="h-7 text-emerald-600"
                              onClick={() => changeStatusMutation.mutate({ id: task.id, status: 2 })}>
                              {t("project.taskAction.done")}
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                      {t("common.noData")}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
            <TablePagination
              page={queryParams.page || 1}
              pageSize={queryParams.pageSize || 10}
              total={total}
              onPageChange={(page) => setQueryParams((p) => ({ ...p, page }))}
              onPageSizeChange={(pageSize) => setQueryParams((p) => ({ ...p, page: 1, pageSize }))}
            />
          </div>
        </div>
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
