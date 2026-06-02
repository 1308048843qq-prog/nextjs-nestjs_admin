"use client"

import { useState } from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { projectResourceApi, sysUserApi } from "@/lib/api"
import { usePermissions } from "@/hooks/use-permissions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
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
import type { ProjectResource } from "@/types/project"
import { ControlShell } from "../_control/control-shell"

interface ResourceForm {
  userId: number | null
  roleName: string
  allocationPct: number
  startDate: string
  endDate: string
}

const defaultForm: ResourceForm = {
  userId: null,
  roleName: "",
  allocationPct: 100,
  startDate: "",
  endDate: "",
}

export default function ProjectResourcePage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { hasPermission } = usePermissions()

  const [projectId, setProjectId] = useState<number | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<ProjectResource | null>(null)
  const [form, setForm] = useState<ResourceForm>(defaultForm)
  const [deleting, setDeleting] = useState<ProjectResource | null>(null)

  const { data: result } = useQuery({
    queryKey: ["project-resources", projectId],
    queryFn: () => projectResourceApi.list({ projectId, page: 1, pageSize: 500 }),
    enabled: !!projectId,
  })
  const items: ProjectResource[] = result?.items || []

  const { data: usersResult } = useQuery({
    queryKey: ["project-user-options"],
    queryFn: () => sysUserApi.list({ page: 1, pageSize: 1000 }),
  })
  const users = usersResult?.items || []

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload: Record<string, unknown> = {
        userId: form.userId ?? undefined,
        roleName: form.roleName || undefined,
        allocationPct: form.allocationPct,
        startDate: form.startDate || undefined,
        endDate: form.endDate || undefined,
      }
      if (editing) return projectResourceApi.update(editing.id, payload)
      return projectResourceApi.create({ ...payload, projectId })
    },
    onSuccess: () => {
      toast.success(editing ? t("project.msg.updateSuccess") : t("project.msg.createSuccess"))
      setFormOpen(false)
      queryClient.invalidateQueries({ queryKey: ["project-resources", projectId] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.updateFail")),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => projectResourceApi.remove(id),
    onSuccess: () => {
      toast.success(t("common.deleteSuccess"))
      setDeleting(null)
      queryClient.invalidateQueries({ queryKey: ["project-resources", projectId] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.deleteFail")),
  })

  const openCreate = () => {
    setEditing(null)
    setForm(defaultForm)
    setFormOpen(true)
  }

  const openEdit = (res: ProjectResource) => {
    setEditing(res)
    setForm({
      userId: res.userId,
      roleName: res.roleName || "",
      allocationPct: res.allocationPct,
      startDate: res.startDate ? res.startDate.slice(0, 10) : "",
      endDate: res.endDate ? res.endDate.slice(0, 10) : "",
    })
    setFormOpen(true)
  }

  return (
    <ControlShell
      projectId={projectId}
      onProjectChange={setProjectId}
      toolbar={
        hasPermission("project:resource:add") && (
          <Button size="sm" onClick={openCreate}>
            <Plus className="mr-1 h-4 w-4" />
            {t("project.resource.add")}
          </Button>
        )
      }
    >
      <div className="bg-card rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("project.resource.fields.user")}</TableHead>
              <TableHead>{t("project.resource.fields.roleName")}</TableHead>
              <TableHead>{t("project.resource.fields.allocationPct")}</TableHead>
              <TableHead>{t("project.resource.fields.startDate")}</TableHead>
              <TableHead>{t("project.resource.fields.endDate")}</TableHead>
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
              items.map((res) => (
                <TableRow key={res.id}>
                  <TableCell className="font-medium">{res.userIdName || "-"}</TableCell>
                  <TableCell>{res.roleName || "-"}</TableCell>
                  <TableCell>{res.allocationPct}%</TableCell>
                  <TableCell>{res.startDate ? res.startDate.slice(0, 10) : "-"}</TableCell>
                  <TableCell>{res.endDate ? res.endDate.slice(0, 10) : "-"}</TableCell>
                  <TableCell className="text-right">
                    {hasPermission("project:resource:edit") && (
                      <Button variant="ghost" size="icon" onClick={() => openEdit(res)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                    )}
                    {hasPermission("project:resource:remove") && (
                      <Button variant="ghost" size="icon" onClick={() => setDeleting(res)}>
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
            <DialogTitle>{editing ? t("project.resource.edit") : t("project.resource.add")}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <Label>{t("project.resource.fields.user")}</Label>
              <Select
                value={form.userId != null ? String(form.userId) : ""}
                onValueChange={(v: string | null) => setForm({ ...form, userId: v ? Number(v) : null })}
              >
                <SelectTrigger><SelectValue placeholder={t("project.resource.fields.user")} /></SelectTrigger>
                <SelectContent>
                  {users.map((u: any) => (
                    <SelectItem key={u.id} value={String(u.id)}>{u.nickname || u.username}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label>{t("project.resource.fields.roleName")}</Label>
                <Input
                  value={form.roleName}
                  onChange={(e) => setForm({ ...form, roleName: e.target.value })}
                  placeholder={t("project.resource.fields.roleName")}
                />
              </div>
              <div className="grid gap-2">
                <Label>{t("project.resource.fields.allocationPct")}</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={form.allocationPct}
                  onChange={(e) => setForm({ ...form, allocationPct: Number(e.target.value) })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label>{t("project.resource.fields.startDate")}</Label>
                <Input
                  type="date"
                  value={form.startDate}
                  onChange={(e) => setForm({ ...form, startDate: e.target.value })}
                />
              </div>
              <div className="grid gap-2">
                <Label>{t("project.resource.fields.endDate")}</Label>
                <Input
                  type="date"
                  value={form.endDate}
                  onChange={(e) => setForm({ ...form, endDate: e.target.value })}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button
              onClick={() => saveMutation.mutate()}
              disabled={!form.userId || saveMutation.isPending}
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
