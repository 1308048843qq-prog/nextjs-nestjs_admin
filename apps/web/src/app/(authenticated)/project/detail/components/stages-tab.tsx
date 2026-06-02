"use client"

import { useState } from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { projectStageApi } from "@/lib/api"
import { usePermissions } from "@/hooks/use-permissions"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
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
import { Switch } from "@/components/ui/switch"
import { Plus, Edit, Trash2, Flag } from "lucide-react"
import type { ProjectStage } from "@/types/project"
import type { SysUser } from "@/types/system"

const STAGE_STATUS_VARIANT: Record<number, string> = {
  0: "bg-muted text-muted-foreground border-transparent",
  1: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  2: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
}

interface StageFormData {
  name: string
  ownerId: number | null
  status: number
  progress: number
  isMilestone: number
  planStart: string
  planEnd: string
  sort: number
}

const emptyForm: StageFormData = {
  name: "",
  ownerId: null,
  status: 0,
  progress: 0,
  isMilestone: 0,
  planStart: "",
  planEnd: "",
  sort: 0,
}

interface StagesTabProps {
  projectId: number
  users: SysUser[]
  onMutated: () => void
}

export function StagesTab({ projectId, users, onMutated }: StagesTabProps) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { hasPermission } = usePermissions()
  const canManage = hasPermission("project:stage:create")

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<ProjectStage | null>(null)
  const [form, setForm] = useState<StageFormData>(emptyForm)

  const { data: stages = [] } = useQuery<ProjectStage[]>({
    queryKey: ["project-stages", projectId],
    queryFn: () => projectStageApi.list(projectId),
  })

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["project-stages", projectId] })
    onMutated()
  }

  const saveMutation = useMutation({
    mutationFn: (payload: { id?: number; data: Record<string, unknown> }) =>
      payload.id ? projectStageApi.update(payload.id, payload.data) : projectStageApi.create(payload.data),
    onSuccess: () => {
      toast.success(editing ? t("project.msg.updateSuccess") : t("project.msg.createSuccess"))
      setOpen(false)
      setEditing(null)
      invalidate()
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.actionFail")),
  })

  const removeMutation = useMutation({
    mutationFn: (id: number) => projectStageApi.remove(id),
    onSuccess: () => {
      toast.success(t("common.deleteSuccess"))
      invalidate()
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.deleteFail")),
  })

  const userName = (id?: number | null) => {
    if (!id) return "-"
    const u = users.find((x) => x.id === id)
    return u ? u.nickname || u.username : `#${id}`
  }

  const handleAdd = () => {
    setEditing(null)
    setForm(emptyForm)
    setOpen(true)
  }

  const handleEdit = (s: ProjectStage) => {
    setEditing(s)
    setForm({
      name: s.name,
      ownerId: s.ownerId ?? null,
      status: s.status,
      progress: s.progress,
      isMilestone: s.isMilestone ?? 0,
      planStart: s.planStart || "",
      planEnd: s.planEnd || "",
      sort: s.sort,
    })
    setOpen(true)
  }

  const handleSubmit = () => {
    if (!form.name.trim()) {
      toast.error(t("project.validation.stageNameRequired"))
      return
    }
    const data: Record<string, unknown> = {
      name: form.name.trim(),
      ownerId: form.ownerId ?? undefined,
      status: form.status,
      progress: form.progress,
      isMilestone: form.isMilestone,
      planStart: form.planStart || undefined,
      planEnd: form.planEnd || undefined,
      sort: form.sort,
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
      {canManage && (
        <div className="flex justify-end">
          <Button size="sm" onClick={handleAdd}>
            <Plus className="mr-1.5 h-4 w-4" />
            {t("project.stage.add")}
          </Button>
        </div>
      )}
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("project.stage.name")}</TableHead>
              <TableHead>{t("project.stage.owner")}</TableHead>
              <TableHead className="text-center">{t("project.fields.status")}</TableHead>
              <TableHead className="w-40">{t("project.fields.progress")}</TableHead>
              <TableHead className="text-center">{t("project.fields.taskStat")}</TableHead>
              {canManage && <TableHead className="text-center">{t("common.operation")}</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {stages.length ? (
              stages.map((s) => (
                <TableRow key={s.id}>
                  <TableCell className="font-medium">
                    <div className="flex items-center gap-1.5">
                      {s.isMilestone === 1 && (
                        <Flag className="h-3.5 w-3.5 text-amber-500" aria-label={t("project.stage.milestone")} />
                      )}
                      {s.name}
                    </div>
                  </TableCell>
                  <TableCell>{userName(s.ownerId)}</TableCell>
                  <TableCell className="text-center">
                    <Badge className={`text-xs ${STAGE_STATUS_VARIANT[s.status] ?? ""}`}>
                      {t(`project.stageStatus.${s.status}`)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Progress value={s.progress} className="w-20" />
                      <span className="text-xs text-muted-foreground w-9 text-right">{s.progress}%</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">
                    {s.taskDoneCount ?? 0}/{s.taskCount ?? 0}
                  </TableCell>
                  {canManage && (
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => handleEdit(s)}>
                          <Edit className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="text-destructive h-7 w-7"
                          onClick={() => removeMutation.mutate(s.id)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={canManage ? 6 : 5} className="h-20 text-center text-muted-foreground">
                  {t("common.noData")}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>{editing ? t("project.stage.edit") : t("project.stage.add")}</DialogTitle>
            <DialogDescription>{t("project.stage.formDesc")}</DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-4 py-2">
            <div className="col-span-2 space-y-1.5">
              <Label>{t("project.stage.name")} *</Label>
              <Input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} />
            </div>
            <div className="space-y-1.5">
              <Label>{t("project.stage.owner")}</Label>
              <Select
                value={form.ownerId != null ? String(form.ownerId) : ""}
                onValueChange={(v: string | null) => setForm((p) => ({ ...p, ownerId: v ? Number(v) : null }))}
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
              <Label>{t("project.fields.status")}</Label>
              <Select
                value={String(form.status)}
                onValueChange={(v: string | null) => setForm((p) => ({ ...p, status: Number(v) }))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {[0, 1, 2].map((s) => (
                    <SelectItem key={s} value={String(s)}>
                      {t(`project.stageStatus.${s}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("project.fields.progress")}</Label>
              <Input
                type="number"
                min={0}
                max={100}
                value={form.progress}
                onChange={(e) => setForm((p) => ({ ...p, progress: Number(e.target.value) }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t("project.fields.sort")}</Label>
              <Input
                type="number"
                min={0}
                value={form.sort}
                onChange={(e) => setForm((p) => ({ ...p, sort: Number(e.target.value) }))}
              />
            </div>
            <div className="col-span-2 flex items-center justify-between rounded-md border px-3 py-2">
              <div className="flex items-center gap-2">
                <Flag className="h-4 w-4 text-amber-500" />
                <Label className="cursor-pointer">{t("project.stage.milestone")}</Label>
              </div>
              <Switch
                checked={form.isMilestone === 1}
                onCheckedChange={(c: boolean) => setForm((p) => ({ ...p, isMilestone: c ? 1 : 0 }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t("project.fields.planStart")}</Label>
              <DateTimePicker value={form.planStart} onChange={(v) => setForm((p) => ({ ...p, planStart: v }))} className="w-full" />
            </div>
            <div className="space-y-1.5">
              <Label>{t("project.fields.planEnd")}</Label>
              <DateTimePicker value={form.planEnd} onChange={(v) => setForm((p) => ({ ...p, planEnd: v }))} className="w-full" />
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
