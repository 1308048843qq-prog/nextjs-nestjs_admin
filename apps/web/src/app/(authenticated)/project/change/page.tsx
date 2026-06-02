"use client"

import { useState } from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { projectChangeApi, sysUserApi } from "@/lib/api"
import { usePermissions } from "@/hooks/use-permissions"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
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
import { Plus, Pencil, Trash2, Send } from "lucide-react"
import type { ProjectChange } from "@/types/project"
import { ControlShell } from "../_control/control-shell"

const STATUS_VARIANT: Record<number, string> = {
  0: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  1: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  2: "bg-red-500/10 text-red-600 border-red-500/20",
}

interface ChangeForm {
  title: string
  changeType: string
  reason: string
  content: string
  impact: string
}

const defaultForm: ChangeForm = {
  title: "",
  changeType: "",
  reason: "",
  content: "",
  impact: "",
}

export default function ProjectChangePage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { hasPermission } = usePermissions()

  const [projectId, setProjectId] = useState<number | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<ProjectChange | null>(null)
  const [form, setForm] = useState<ChangeForm>(defaultForm)
  const [deleting, setDeleting] = useState<ProjectChange | null>(null)
  const [submitting, setSubmitting] = useState<ProjectChange | null>(null)
  const [approverId, setApproverId] = useState<number | null>(null)

  const { data: result } = useQuery({
    queryKey: ["project-changes", projectId],
    queryFn: () => projectChangeApi.list({ projectId, page: 1, pageSize: 500 }),
    enabled: !!projectId,
  })
  const items: ProjectChange[] = result?.items || []

  const { data: usersResult } = useQuery({
    queryKey: ["project-user-options"],
    queryFn: () => sysUserApi.list({ page: 1, pageSize: 1000 }),
  })
  const users = usersResult?.items || []

  const statusLabel = (v: number) => t(`project.change.status.${v}`, { defaultValue: String(v) })

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload: Record<string, unknown> = {
        title: form.title,
        changeType: form.changeType || undefined,
        reason: form.reason || undefined,
        content: form.content || undefined,
        impact: form.impact || undefined,
      }
      if (editing) return projectChangeApi.update(editing.id, payload)
      return projectChangeApi.create({ ...payload, projectId })
    },
    onSuccess: () => {
      toast.success(editing ? t("project.msg.updateSuccess") : t("project.msg.createSuccess"))
      setFormOpen(false)
      queryClient.invalidateQueries({ queryKey: ["project-changes", projectId] })
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.updateFail")),
  })

  const submitMutation = useMutation({
    mutationFn: () => projectChangeApi.submit(submitting!.id, approverId!),
    onSuccess: () => {
      toast.success(t("project.change.submitted"))
      setSubmitting(null)
      setApproverId(null)
      queryClient.invalidateQueries({ queryKey: ["project-changes", projectId] })
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.updateFail")),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => projectChangeApi.remove(id),
    onSuccess: () => {
      toast.success(t("common.deleteSuccess"))
      setDeleting(null)
      queryClient.invalidateQueries({ queryKey: ["project-changes", projectId] })
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.deleteFail")),
  })

  const openCreate = () => {
    setEditing(null)
    setForm(defaultForm)
    setFormOpen(true)
  }

  const openEdit = (change: ProjectChange) => {
    setEditing(change)
    setForm({
      title: change.title,
      changeType: change.changeType || "",
      reason: change.reason || "",
      content: change.content || "",
      impact: change.impact || "",
    })
    setFormOpen(true)
  }

  return (
    <ControlShell
      projectId={projectId}
      onProjectChange={setProjectId}
      toolbar={
        hasPermission("project:change:add") && (
          <Button size="sm" onClick={openCreate}>
            <Plus className="mr-1 h-4 w-4" />
            {t("project.change.add")}
          </Button>
        )
      }
    >
      <div className="bg-card rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("project.change.fields.title")}</TableHead>
              <TableHead>{t("project.change.fields.changeType")}</TableHead>
              <TableHead>{t("project.change.fields.status")}</TableHead>
              <TableHead>{t("project.change.fields.applicant")}</TableHead>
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
              items.map((change) => (
                <TableRow key={change.id}>
                  <TableCell className="font-medium">{change.title}</TableCell>
                  <TableCell>{change.changeType || "-"}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={STATUS_VARIANT[change.status]}>
                      {statusLabel(change.status)}
                    </Badge>
                  </TableCell>
                  <TableCell>{change.createByName || "-"}</TableCell>
                  <TableCell className="text-right">
                    {change.status === 0 && hasPermission("project:change:edit") && (
                      <>
                        <Button variant="ghost" size="icon" onClick={() => openEdit(change)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title={t("project.change.submit")}
                          onClick={() => { setSubmitting(change); setApproverId(null) }}
                        >
                          <Send className="h-4 w-4" />
                        </Button>
                      </>
                    )}
                    {hasPermission("project:change:remove") && (
                      <Button variant="ghost" size="icon" onClick={() => setDeleting(change)}>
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
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? t("project.change.edit") : t("project.change.add")}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <Label>{t("project.change.fields.title")}</Label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label>{t("project.change.fields.changeType")}</Label>
              <Input value={form.changeType} onChange={(e) => setForm({ ...form, changeType: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label>{t("project.change.fields.reason")}</Label>
              <Textarea value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label>{t("project.change.fields.content")}</Label>
              <Textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label>{t("project.change.fields.impact")}</Label>
              <Textarea value={form.impact} onChange={(e) => setForm({ ...form, impact: e.target.value })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)}>{t("common.cancel")}</Button>
            <Button onClick={() => saveMutation.mutate()} disabled={!form.title || saveMutation.isPending}>
              {t("common.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!submitting} onOpenChange={(o: boolean) => !o && setSubmitting(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("project.change.submit")}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-2 py-2">
            <Label>{t("project.change.fields.approver")}</Label>
            <Select
              value={approverId != null ? String(approverId) : ""}
              onValueChange={(v: string | null) => setApproverId(v ? Number(v) : null)}
            >
              <SelectTrigger><SelectValue placeholder={t("common.select")} /></SelectTrigger>
              <SelectContent>
                {users.map((u: any) => (
                  <SelectItem key={u.id} value={String(u.id)}>{u.nickname || u.username}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSubmitting(null)}>{t("common.cancel")}</Button>
            <Button onClick={() => submitMutation.mutate()} disabled={!approverId || submitMutation.isPending}>
              {t("project.change.submit")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={(o: boolean) => !o && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("common.confirmDelete")}</AlertDialogTitle>
            <AlertDialogDescription>{deleting?.title}</AlertDialogDescription>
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
