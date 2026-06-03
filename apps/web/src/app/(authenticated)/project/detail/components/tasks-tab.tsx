"use client"

import { useState } from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { projectTaskApi, projectStageApi } from "@/lib/api"
import { useDict } from "@/hooks/use-dict"
import { usePermissions } from "@/hooks/use-permissions"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog"
import { DateTimePicker } from "@/components/ui/date-time-picker"
import { Plus, Edit, Trash2, Play, CheckCircle2, MessageSquare } from "lucide-react"
import type { ProjectTask, ProjectStage } from "@/types/project"
import type { SysUser } from "@/types/system"
import { TaskDetailDialog } from "./task-detail-dialog"

const TASK_STATUS_VARIANT: Record<number, string> = {
  0: "bg-muted text-muted-foreground border-transparent",
  1: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  2: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  3: "bg-zinc-500/10 text-zinc-600 border-zinc-500/20",
}

interface TaskFormData {
  title: string
  taskType: number
  parentId: number | null
  stageId: number | null
  assigneeId: number | null
  priority: number
  status: number
  planStart: string
  dueDate: string
  description: string
}

const emptyForm: TaskFormData = {
  title: "",
  taskType: 2,
  parentId: null,
  stageId: null,
  assigneeId: null,
  priority: 2,
  status: 0,
  planStart: "",
  dueDate: "",
  description: "",
}

const TASK_TYPE_VARIANT: Record<number, string> = {
  1: "bg-violet-500/10 text-violet-600 border-violet-500/20",
  2: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  3: "bg-amber-500/10 text-amber-600 border-amber-500/20",
}

interface TasksTabProps {
  projectId: number
  users: SysUser[]
  onMutated: () => void
}

export function TasksTab({ projectId, users, onMutated }: TasksTabProps) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { dict: statusDict, getLabel: statusLabel } = useDict("task_status")
  const { dict: priorityDict, getLabel: priorityLabel } = useDict("project_priority")
  const { hasPermission } = usePermissions()
  const canManage = hasPermission("project:task:create")

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<ProjectTask | null>(null)
  const [form, setForm] = useState<TaskFormData>(emptyForm)
  const [stageFilter, setStageFilter] = useState<string>("")
  const [detailTask, setDetailTask] = useState<ProjectTask | null>(null)

  const { data: stages = [] } = useQuery<ProjectStage[]>({
    queryKey: ["project-stages", projectId],
    queryFn: () => projectStageApi.list(projectId),
  })

  const { data: result } = useQuery({
    queryKey: ["project-tasks", projectId, stageFilter],
    queryFn: () => {
      const params: Record<string, unknown> = { projectId, page: 1, pageSize: 100 }
      if (stageFilter && stageFilter !== "all") params.stageId = Number(stageFilter)
      return projectTaskApi.list(params)
    },
  })

  const tasks: ProjectTask[] = result?.items || []

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["project-tasks", projectId] })
    queryClient.invalidateQueries({ queryKey: ["project-stages", projectId] })
    onMutated()
  }

  const saveMutation = useMutation({
    mutationFn: (payload: { id?: number; data: Record<string, unknown> }) =>
      payload.id ? projectTaskApi.update(payload.id, payload.data) : projectTaskApi.create(payload.data),
    onSuccess: () => {
      toast.success(editing ? t("project.msg.updateSuccess") : t("project.msg.createSuccess"))
      setOpen(false)
      setEditing(null)
      invalidate()
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.actionFail")),
  })

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: number }) => projectTaskApi.changeStatus(id, status),
    onSuccess: () => {
      toast.success(t("project.msg.taskStatusUpdated"))
      invalidate()
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.updateFail")),
  })

  const removeMutation = useMutation({
    mutationFn: (id: number) => projectTaskApi.remove(id),
    onSuccess: () => {
      toast.success(t("common.deleteSuccess"))
      invalidate()
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.deleteFail")),
  })

  const handleAdd = () => {
    setEditing(null)
    setForm(emptyForm)
    setOpen(true)
  }

  const handleEdit = (task: ProjectTask) => {
    setEditing(task)
    setForm({
      title: task.title,
      taskType: task.taskType ?? 2,
      parentId: task.parentId ?? null,
      stageId: task.stageId ?? null,
      assigneeId: task.assigneeId ?? null,
      priority: task.priority,
      status: task.status,
      planStart: task.planStart || "",
      dueDate: task.dueDate || "",
      description: task.description || "",
    })
    setOpen(true)
  }

  const handleSubmit = () => {
    if (!form.title.trim()) {
      toast.error(t("project.validation.taskTitleRequired"))
      return
    }
    const data: Record<string, unknown> = {
      title: form.title.trim(),
      taskType: form.taskType,
      parentId: form.parentId ?? undefined,
      stageId: form.stageId ?? undefined,
      assigneeId: form.assigneeId ?? undefined,
      priority: form.priority,
      status: form.status,
      planStart: form.planStart || undefined,
      dueDate: form.dueDate || undefined,
      description: form.description || undefined,
    }
    if (editing) {
      saveMutation.mutate({ id: editing.id, data })
    } else {
      data.projectId = projectId
      saveMutation.mutate({ data })
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-sm font-medium">{t("project.stage.name")}:</span>
          <Select value={stageFilter} onValueChange={(v: string | null) => setStageFilter(v ?? "")}>
            <SelectTrigger className="h-9 w-44">
              <SelectValue placeholder={t("common.status.all")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("common.status.all")}</SelectItem>
              {stages.map((s) => (
                <SelectItem key={s.id} value={String(s.id)}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        {canManage && (
          <Button size="sm" onClick={handleAdd}>
            <Plus className="mr-1.5 h-4 w-4" />
            {t("project.task.add")}
          </Button>
        )}
      </div>

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("project.fields.taskTitle")}</TableHead>
              <TableHead className="text-center">{t("project.fields.taskType")}</TableHead>
              <TableHead>{t("project.fields.stageName")}</TableHead>
              <TableHead>{t("project.task.assignee")}</TableHead>
              <TableHead className="text-center">{t("project.fields.priority")}</TableHead>
              <TableHead className="text-center">{t("project.fields.taskStatus")}</TableHead>
              <TableHead>{t("project.fields.dueDate")}</TableHead>
              {canManage && <TableHead className="text-center">{t("common.operation")}</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {tasks.length ? (
              tasks.map((task) => (
                <TableRow key={task.id}>
                  <TableCell className="font-medium">{task.title}</TableCell>
                  <TableCell className="text-center">
                    <Badge className={`text-xs ${TASK_TYPE_VARIANT[task.taskType ?? 2] ?? ""}`}>
                      {t(`project.task.taskType.${task.taskType ?? 2}`)}
                    </Badge>
                  </TableCell>
                  <TableCell>{task.stageName || "-"}</TableCell>
                  <TableCell>{task.assigneeName || "-"}</TableCell>
                  <TableCell className="text-center">{priorityLabel(task.priority)}</TableCell>
                  <TableCell className="text-center">
                    <Badge className={`text-xs ${TASK_STATUS_VARIANT[task.status] ?? ""}`}>
                      {statusLabel(task.status)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {task.dueDate ? new Date(task.dueDate).toLocaleDateString("zh-CN") : "-"}
                  </TableCell>
                  {canManage && (
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setDetailTask(task)}>
                          <MessageSquare className="h-3.5 w-3.5" />
                        </Button>
                        {task.status !== 1 && task.status !== 2 && (
                          <Button variant="ghost" size="icon" className="h-7 w-7"
                            onClick={() => statusMutation.mutate({ id: task.id, status: 1 })}>
                            <Play className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        {task.status !== 2 && (
                          <Button variant="ghost" size="icon" className="text-emerald-600 h-7 w-7"
                            onClick={() => statusMutation.mutate({ id: task.id, status: 2 })}>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleEdit(task)}>
                          <Edit className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="text-destructive h-7 w-7"
                          onClick={() => removeMutation.mutate(task.id)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={canManage ? 8 : 7} className="h-20 text-center text-muted-foreground">
                  {t("common.noData")}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <TaskDetailDialog
        task={detailTask}
        projectId={projectId}
        open={!!detailTask}
        onOpenChange={(o) => { if (!o) setDetailTask(null) }}
      />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>{editing ? t("project.task.edit") : t("project.task.add")}</DialogTitle>
            <DialogDescription>{t("project.task.formDesc")}</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-2">
            <div className="col-span-2 space-y-1.5">
              <Label>{t("project.fields.taskTitle")} *</Label>
              <Input value={form.title} onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("project.fields.taskType")}</Label>
              <Select
                value={String(form.taskType)}
                onValueChange={(v: string | null) => setForm((p) => ({ ...p, taskType: Number(v) }))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">{t("project.task.taskType.1")}</SelectItem>
                  <SelectItem value="2">{t("project.task.taskType.2")}</SelectItem>
                  <SelectItem value="3">{t("project.task.taskType.3")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("project.fields.parentTask")}</Label>
              <Select
                value={form.parentId != null ? String(form.parentId) : "none"}
                onValueChange={(v: string | null) =>
                  setForm((p) => ({ ...p, parentId: v && v !== "none" ? Number(v) : null }))
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={t("project.placeholder.select")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">{t("project.task.noParent")}</SelectItem>
                  {tasks
                    .filter((tk) => tk.id !== editing?.id)
                    .map((tk) => (
                      <SelectItem key={tk.id} value={String(tk.id)}>
                        {tk.title}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("project.fields.stageName")}</Label>
              <Select
                value={form.stageId != null ? String(form.stageId) : ""}
                onValueChange={(v: string | null) => setForm((p) => ({ ...p, stageId: v ? Number(v) : null }))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={t("project.placeholder.select")} />
                </SelectTrigger>
                <SelectContent>
                  {stages.map((s) => (
                    <SelectItem key={s.id} value={String(s.id)}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("project.task.assignee")}</Label>
              <Select
                value={form.assigneeId != null ? String(form.assigneeId) : ""}
                onValueChange={(v: string | null) => setForm((p) => ({ ...p, assigneeId: v ? Number(v) : null }))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={t("project.placeholder.select")} />
                </SelectTrigger>
                <SelectContent>
                  {users.map((u) => (
                    <SelectItem key={u.id} value={String(u.id)}>
                      {u.nickname || u.username}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("project.fields.priority")}</Label>
              <Select
                value={String(form.priority)}
                onValueChange={(v: string | null) => setForm((p) => ({ ...p, priority: Number(v) }))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {priorityDict.map((d) => (
                    <SelectItem key={d.dictValue} value={d.dictValue}>
                      {t(d.dictLabel)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("project.fields.taskStatus")}</Label>
              <Select
                value={String(form.status)}
                onValueChange={(v: string | null) => setForm((p) => ({ ...p, status: Number(v) }))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {statusDict.map((d) => (
                    <SelectItem key={d.dictValue} value={d.dictValue}>
                      {t(d.dictLabel)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("project.fields.planStart")}</Label>
              <DateTimePicker value={form.planStart} onChange={(v) => setForm((p) => ({ ...p, planStart: v }))} className="w-full" />
            </div>
            <div className="space-y-1.5">
              <Label>{t("project.fields.dueDate")}</Label>
              <DateTimePicker value={form.dueDate} onChange={(v) => setForm((p) => ({ ...p, dueDate: v }))} className="w-full" />
            </div>
            <div className="col-span-2 space-y-1.5">
              <Label>{t("project.fields.description")}</Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              {t("common.actions.cancel")}
            </Button>
            <Button onClick={handleSubmit} disabled={saveMutation.isPending}>
              {t("common.actions.confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
