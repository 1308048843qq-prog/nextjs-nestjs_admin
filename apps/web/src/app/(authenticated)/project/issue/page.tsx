"use client"

import { useState } from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { projectIssueApi, sysUserApi } from "@/lib/api"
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
import { Plus, Pencil, Trash2 } from "lucide-react"
import type { ProjectIssue } from "@/types/project"
import { ControlShell } from "../_control/control-shell"

const PRIORITY_VARIANT: Record<number, string> = {
  1: "bg-muted text-muted-foreground border-transparent",
  2: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  3: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  4: "bg-red-500/10 text-red-600 border-red-500/20",
}

interface IssueForm {
  title: string
  description: string
  priority: number
  status: number
  assigneeId: number | null
  dueDate: string
  resolution: string
}

const defaultForm: IssueForm = {
  title: "",
  description: "",
  priority: 2,
  status: 0,
  assigneeId: null,
  dueDate: "",
  resolution: "",
}

export default function ProjectIssuePage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { hasPermission } = usePermissions()

  const [projectId, setProjectId] = useState<number | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<ProjectIssue | null>(null)
  const [form, setForm] = useState<IssueForm>(defaultForm)
  const [deleting, setDeleting] = useState<ProjectIssue | null>(null)

  const { data: result } = useQuery({
    queryKey: ["project-issues", projectId],
    queryFn: () => projectIssueApi.list({ projectId, page: 1, pageSize: 500 }),
    enabled: !!projectId,
  })
  const items: ProjectIssue[] = result?.items || []

  const { data: usersResult } = useQuery({
    queryKey: ["project-user-options"],
    queryFn: () => sysUserApi.list({ page: 1, pageSize: 1000 }),
  })
  const users = usersResult?.items || []

  const priorityLabel = (v: number) => t(`project.issue.priority.${v}`, { defaultValue: String(v) })
  const statusLabel = (v: number) => t(`project.issue.status.${v}`, { defaultValue: String(v) })

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload: Record<string, unknown> = {
        title: form.title,
        description: form.description || undefined,
        priority: form.priority,
        status: form.status,
        assigneeId: form.assigneeId ?? undefined,
        dueDate: form.dueDate || undefined,
        resolution: form.resolution || undefined,
      }
      if (editing) return projectIssueApi.update(editing.id, payload)
      return projectIssueApi.create({ ...payload, projectId })
    },
    onSuccess: () => {
      toast.success(editing ? t("project.msg.updateSuccess") : t("project.msg.createSuccess"))
      setFormOpen(false)
      queryClient.invalidateQueries({ queryKey: ["project-issues", projectId] })
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.updateFail")),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => projectIssueApi.remove(id),
    onSuccess: () => {
      toast.success(t("common.deleteSuccess"))
      setDeleting(null)
      queryClient.invalidateQueries({ queryKey: ["project-issues", projectId] })
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.deleteFail")),
  })

  const openCreate = () => {
    setEditing(null)
    setForm(defaultForm)
    setFormOpen(true)
  }

  const openEdit = (issue: ProjectIssue) => {
    setEditing(issue)
    setForm({
      title: issue.title,
      description: issue.description || "",
      priority: issue.priority,
      status: issue.status,
      assigneeId: issue.assigneeId ?? null,
      dueDate: issue.dueDate ? issue.dueDate.slice(0, 10) : "",
      resolution: issue.resolution || "",
    })
    setFormOpen(true)
  }

  return (
    <ControlShell
      projectId={projectId}
      onProjectChange={setProjectId}
      toolbar={
        hasPermission("project:issue:add") && (
          <Button size="sm" onClick={openCreate}>
            <Plus className="mr-1 h-4 w-4" />
            {t("project.issue.add")}
          </Button>
        )
      }
    >
      <div className="bg-card rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("project.issue.fields.title")}</TableHead>
              <TableHead>{t("project.issue.fields.priority")}</TableHead>
              <TableHead>{t("project.issue.fields.status")}</TableHead>
              <TableHead>{t("project.issue.fields.assignee")}</TableHead>
              <TableHead>{t("project.issue.fields.dueDate")}</TableHead>
              <TableHead className="text-right">{t("common.operation")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="text-muted-foreground h-24 text-center">
                  {t("common.noData")}
                </TableCell>
              </TableRow>
            ) : (
              items.map((issue) => (
                <TableRow key={issue.id}>
                  <TableCell className="font-medium">{issue.title}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={PRIORITY_VARIANT[issue.priority]}>
                      {priorityLabel(issue.priority)}
                    </Badge>
                  </TableCell>
                  <TableCell>{statusLabel(issue.status)}</TableCell>
                  <TableCell>{issue.assigneeIdName || "-"}</TableCell>
                  <TableCell>{issue.dueDate ? issue.dueDate.slice(0, 10) : "-"}</TableCell>
                  <TableCell className="text-right">
                    {hasPermission("project:issue:edit") && (
                      <Button variant="ghost" size="icon" onClick={() => openEdit(issue)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                    )}
                    {hasPermission("project:issue:remove") && (
                      <Button variant="ghost" size="icon" onClick={() => setDeleting(issue)}>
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
            <DialogTitle>{editing ? t("project.issue.edit") : t("project.issue.add")}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <Label>{t("project.issue.fields.title")}</Label>
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder={t("project.issue.fields.title")}
              />
            </div>
            <div className="grid gap-2">
              <Label>{t("project.issue.fields.description")}</Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label>{t("project.issue.fields.priority")}</Label>
                <Select
                  value={String(form.priority)}
                  onValueChange={(v: string | null) => setForm({ ...form, priority: Number(v) })}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4].map((v) => (
                      <SelectItem key={v} value={String(v)}>{priorityLabel(v)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>{t("project.issue.fields.status")}</Label>
                <Select
                  value={String(form.status)}
                  onValueChange={(v: string | null) => setForm({ ...form, status: Number(v) })}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[0, 1, 2, 3].map((v) => (
                      <SelectItem key={v} value={String(v)}>{statusLabel(v)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label>{t("project.issue.fields.assignee")}</Label>
                <Select
                  value={form.assigneeId != null ? String(form.assigneeId) : ""}
                  onValueChange={(v: string | null) => setForm({ ...form, assigneeId: v ? Number(v) : null })}
                >
                  <SelectTrigger><SelectValue placeholder={t("common.select")} /></SelectTrigger>
                  <SelectContent>
                    {users.map((u: any) => (
                      <SelectItem key={u.id} value={String(u.id)}>{u.nickname || u.username}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>{t("project.issue.fields.dueDate")}</Label>
                <Input
                  type="date"
                  value={form.dueDate}
                  onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label>{t("project.issue.fields.resolution")}</Label>
              <Textarea
                value={form.resolution}
                onChange={(e) => setForm({ ...form, resolution: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button onClick={() => saveMutation.mutate()} disabled={!form.title || saveMutation.isPending}>
              {t("common.save")}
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
