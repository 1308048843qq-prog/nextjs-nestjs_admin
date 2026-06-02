"use client"

import { useState } from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { projectRiskApi, sysUserApi } from "@/lib/api"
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
import type { ProjectRisk } from "@/types/project"
import { ControlShell } from "../_control/control-shell"

const LEVEL_VARIANT: Record<number, string> = {
  1: "bg-muted text-muted-foreground border-transparent",
  2: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  3: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  4: "bg-red-500/10 text-red-600 border-red-500/20",
}

interface RiskForm {
  title: string
  probability: number
  impact: number
  level: number
  status: number
  strategy: string
  ownerId: number | null
  dueDate: string
}

const defaultForm: RiskForm = {
  title: "",
  probability: 2,
  impact: 2,
  level: 2,
  status: 0,
  strategy: "",
  ownerId: null,
  dueDate: "",
}

export default function ProjectRiskPage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { hasPermission } = usePermissions()

  const [projectId, setProjectId] = useState<number | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<ProjectRisk | null>(null)
  const [form, setForm] = useState<RiskForm>(defaultForm)
  const [deleting, setDeleting] = useState<ProjectRisk | null>(null)

  const { data: result } = useQuery({
    queryKey: ["project-risks", projectId],
    queryFn: () => projectRiskApi.list({ projectId, page: 1, pageSize: 500 }),
    enabled: !!projectId,
  })
  const items: ProjectRisk[] = result?.items || []

  const { data: usersResult } = useQuery({
    queryKey: ["project-user-options"],
    queryFn: () => sysUserApi.list({ page: 1, pageSize: 1000 }),
  })
  const users = usersResult?.items || []

  const levelLabel = (v: number) =>
    t(`project.risk.level.${v}`, { defaultValue: String(v) })
  const statusLabel = (v: number) =>
    t(`project.risk.status.${v}`, { defaultValue: String(v) })
  const rateLabel = (v: number) =>
    t(`project.risk.rate.${v}`, { defaultValue: String(v) })

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload: Record<string, unknown> = {
        title: form.title,
        probability: form.probability,
        impact: form.impact,
        level: form.level,
        status: form.status,
        strategy: form.strategy || undefined,
        ownerId: form.ownerId ?? undefined,
        dueDate: form.dueDate || undefined,
      }
      if (editing) return projectRiskApi.update(editing.id, payload)
      return projectRiskApi.create({ ...payload, projectId })
    },
    onSuccess: () => {
      toast.success(editing ? t("project.msg.updateSuccess") : t("project.msg.createSuccess"))
      setFormOpen(false)
      queryClient.invalidateQueries({ queryKey: ["project-risks", projectId] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.updateFail")),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => projectRiskApi.remove(id),
    onSuccess: () => {
      toast.success(t("common.deleteSuccess"))
      setDeleting(null)
      queryClient.invalidateQueries({ queryKey: ["project-risks", projectId] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.deleteFail")),
  })

  const openCreate = () => {
    setEditing(null)
    setForm(defaultForm)
    setFormOpen(true)
  }

  const openEdit = (risk: ProjectRisk) => {
    setEditing(risk)
    setForm({
      title: risk.title,
      probability: risk.probability,
      impact: risk.impact,
      level: risk.level,
      status: risk.status,
      strategy: risk.strategy || "",
      ownerId: risk.ownerId ?? null,
      dueDate: risk.dueDate ? risk.dueDate.slice(0, 10) : "",
    })
    setFormOpen(true)
  }

  return (
    <ControlShell
      projectId={projectId}
      onProjectChange={setProjectId}
      toolbar={
        hasPermission("project:risk:add") && (
          <Button size="sm" onClick={openCreate}>
            <Plus className="mr-1 h-4 w-4" />
            {t("project.risk.add")}
          </Button>
        )
      }
    >
      <div className="bg-card rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("project.risk.fields.title")}</TableHead>
              <TableHead>{t("project.risk.fields.probability")}</TableHead>
              <TableHead>{t("project.risk.fields.impact")}</TableHead>
              <TableHead>{t("project.risk.fields.level")}</TableHead>
              <TableHead>{t("project.risk.fields.status")}</TableHead>
              <TableHead>{t("project.risk.fields.owner")}</TableHead>
              <TableHead>{t("project.risk.fields.dueDate")}</TableHead>
              <TableHead className="text-right">{t("common.operation")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-muted-foreground h-24 text-center">
                  {t("common.noData")}
                </TableCell>
              </TableRow>
            ) : (
              items.map((risk) => (
                <TableRow key={risk.id}>
                  <TableCell className="font-medium">{risk.title}</TableCell>
                  <TableCell>{rateLabel(risk.probability)}</TableCell>
                  <TableCell>{rateLabel(risk.impact)}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={LEVEL_VARIANT[risk.level]}>
                      {levelLabel(risk.level)}
                    </Badge>
                  </TableCell>
                  <TableCell>{statusLabel(risk.status)}</TableCell>
                  <TableCell>{risk.ownerIdName || "-"}</TableCell>
                  <TableCell>{risk.dueDate ? risk.dueDate.slice(0, 10) : "-"}</TableCell>
                  <TableCell className="text-right">
                    {hasPermission("project:risk:edit") && (
                      <Button variant="ghost" size="icon" onClick={() => openEdit(risk)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                    )}
                    {hasPermission("project:risk:remove") && (
                      <Button variant="ghost" size="icon" onClick={() => setDeleting(risk)}>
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
            <DialogTitle>{editing ? t("project.risk.edit") : t("project.risk.add")}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <Label>{t("project.risk.fields.title")}</Label>
              <Input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder={t("project.risk.fields.title")}
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="grid gap-2">
                <Label>{t("project.risk.fields.probability")}</Label>
                <Select
                  value={String(form.probability)}
                  onValueChange={(v: string | null) => setForm({ ...form, probability: Number(v) })}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3].map((v) => (
                      <SelectItem key={v} value={String(v)}>{rateLabel(v)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>{t("project.risk.fields.impact")}</Label>
                <Select
                  value={String(form.impact)}
                  onValueChange={(v: string | null) => setForm({ ...form, impact: Number(v) })}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3].map((v) => (
                      <SelectItem key={v} value={String(v)}>{rateLabel(v)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>{t("project.risk.fields.level")}</Label>
                <Select
                  value={String(form.level)}
                  onValueChange={(v: string | null) => setForm({ ...form, level: Number(v) })}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[1, 2, 3, 4].map((v) => (
                      <SelectItem key={v} value={String(v)}>{levelLabel(v)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label>{t("project.risk.fields.status")}</Label>
                <Select
                  value={String(form.status)}
                  onValueChange={(v: string | null) => setForm({ ...form, status: Number(v) })}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[0, 1, 2].map((v) => (
                      <SelectItem key={v} value={String(v)}>{statusLabel(v)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>{t("project.risk.fields.owner")}</Label>
                <Select
                  value={form.ownerId != null ? String(form.ownerId) : ""}
                  onValueChange={(v: string | null) => setForm({ ...form, ownerId: v ? Number(v) : null })}
                >
                  <SelectTrigger><SelectValue placeholder={t("common.select")} /></SelectTrigger>
                  <SelectContent>
                    {users.map((u: any) => (
                      <SelectItem key={u.id} value={String(u.id)}>{u.nickname || u.username}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-2">
              <Label>{t("project.risk.fields.dueDate")}</Label>
              <Input
                type="date"
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              />
            </div>
            <div className="grid gap-2">
              <Label>{t("project.risk.fields.strategy")}</Label>
              <Textarea
                value={form.strategy}
                onChange={(e) => setForm({ ...form, strategy: e.target.value })}
                placeholder={t("project.risk.fields.strategy")}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button
              onClick={() => saveMutation.mutate()}
              disabled={!form.title || saveMutation.isPending}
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
