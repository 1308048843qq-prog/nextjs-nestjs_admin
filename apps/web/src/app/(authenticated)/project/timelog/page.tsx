"use client"

import { useState } from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { projectTimelogApi, sysUserApi } from "@/lib/api"
import { usePermissions } from "@/hooks/use-permissions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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
import { Plus, Pencil, Trash2 } from "lucide-react"
import type { ProjectTimelog } from "@/types/project"
import { ControlShell } from "../_control/control-shell"

interface TimelogForm {
  userId: number | null
  workDate: string
  hours: number
  description: string
}

const defaultForm: TimelogForm = {
  userId: null,
  workDate: new Date().toISOString().slice(0, 10),
  hours: 8,
  description: "",
}

export default function ProjectTimelogPage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { hasPermission } = usePermissions()

  const [projectId, setProjectId] = useState<number | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<ProjectTimelog | null>(null)
  const [form, setForm] = useState<TimelogForm>(defaultForm)
  const [deleting, setDeleting] = useState<ProjectTimelog | null>(null)

  const { data: result } = useQuery({
    queryKey: ["project-timelogs", projectId],
    queryFn: () => projectTimelogApi.list({ projectId, page: 1, pageSize: 500 }),
    enabled: !!projectId,
  })
  const items: ProjectTimelog[] = result?.items || []
  const totalHours: number = result?.totalHours ?? 0

  const { data: usersResult } = useQuery({
    queryKey: ["project-user-options"],
    queryFn: () => sysUserApi.list({ page: 1, pageSize: 1000 }),
  })
  const users = usersResult?.items || []

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload: Record<string, unknown> = {
        userId: form.userId ?? undefined,
        workDate: form.workDate || undefined,
        hours: form.hours,
        description: form.description || undefined,
      }
      if (editing) return projectTimelogApi.update(editing.id, payload)
      return projectTimelogApi.create({ ...payload, projectId })
    },
    onSuccess: () => {
      toast.success(editing ? t("project.msg.updateSuccess") : t("project.msg.createSuccess"))
      setFormOpen(false)
      queryClient.invalidateQueries({ queryKey: ["project-timelogs", projectId] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.updateFail")),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => projectTimelogApi.remove(id),
    onSuccess: () => {
      toast.success(t("common.deleteSuccess"))
      setDeleting(null)
      queryClient.invalidateQueries({ queryKey: ["project-timelogs", projectId] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.deleteFail")),
  })

  const openCreate = () => {
    setEditing(null)
    setForm(defaultForm)
    setFormOpen(true)
  }

  const openEdit = (log: ProjectTimelog) => {
    setEditing(log)
    setForm({
      userId: log.userId,
      workDate: log.workDate ? log.workDate.slice(0, 10) : "",
      hours: log.hours,
      description: log.description || "",
    })
    setFormOpen(true)
  }

  return (
    <ControlShell
      projectId={projectId}
      onProjectChange={setProjectId}
      toolbar={
        hasPermission("project:timelog:add") && (
          <Button size="sm" onClick={openCreate}>
            <Plus className="mr-1 h-4 w-4" />
            {t("project.timelog.add")}
          </Button>
        )
      }
    >
      <div className="bg-card mb-3 flex items-center gap-2 rounded-lg border px-4 py-3 text-sm">
        <span className="text-muted-foreground">{t("project.timelog.totalHours")}:</span>
        <span className="font-semibold">{totalHours}</span>
      </div>
      <div className="bg-card rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("project.timelog.fields.user")}</TableHead>
              <TableHead>{t("project.timelog.fields.workDate")}</TableHead>
              <TableHead>{t("project.timelog.fields.hours")}</TableHead>
              <TableHead>{t("project.timelog.fields.description")}</TableHead>
              <TableHead className="text-right">{t("common.operation")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-muted-foreground h-24 text-center">
                  {t("common.noData")}
                </TableCell>
              </TableRow>
            ) : (
              items.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="font-medium">{log.userIdName || "-"}</TableCell>
                  <TableCell>{log.workDate ? log.workDate.slice(0, 10) : "-"}</TableCell>
                  <TableCell>{log.hours}</TableCell>
                  <TableCell className="max-w-xs truncate">{log.description || "-"}</TableCell>
                  <TableCell className="text-right">
                    {hasPermission("project:timelog:edit") && (
                      <Button variant="ghost" size="icon" onClick={() => openEdit(log)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                    )}
                    {hasPermission("project:timelog:remove") && (
                      <Button variant="ghost" size="icon" onClick={() => setDeleting(log)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{editing ? t("project.timelog.edit") : t("project.timelog.add")}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <Label>{t("project.timelog.fields.user")}</Label>
              <Select
                value={form.userId != null ? String(form.userId) : ""}
                onValueChange={(v: string | null) => setForm({ ...form, userId: v ? Number(v) : null })}
              >
                <SelectTrigger><SelectValue placeholder={t("project.timelog.fields.user")} /></SelectTrigger>
                <SelectContent>
                  {users.map((u: any) => (
                    <SelectItem key={u.id} value={String(u.id)}>{u.nickname || u.username}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label>{t("project.timelog.fields.workDate")}</Label>
                <Input
                  type="date"
                  value={form.workDate}
                  onChange={(e) => setForm({ ...form, workDate: e.target.value })}
                />
              </div>
              <div className="grid gap-2">
                <Label>{t("project.timelog.fields.hours")}</Label>
                <Input
                  type="number"
                  min={0}
                  step={0.5}
                  value={form.hours}
                  onChange={(e) => setForm({ ...form, hours: Number(e.target.value) })}
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label>{t("project.timelog.fields.description")}</Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder={t("project.timelog.fields.description")}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button
              onClick={() => saveMutation.mutate()}
              disabled={!form.userId || !form.workDate || saveMutation.isPending}
            >
              {t("common.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={(o: boolean) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("common.confirmDelete")}</AlertDialogTitle>
            <AlertDialogDescription>{deleting?.userIdName || ""}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={() => deleting && deleteMutation.mutate(deleting.id)}>
              {t("common.actions.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </ControlShell>
  )
}
