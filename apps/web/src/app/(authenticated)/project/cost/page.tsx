"use client"

import { useState } from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { projectCostApi, projectBudgetApi } from "@/lib/api"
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
import type { ProjectCost, ProjectBudget } from "@/types/project"
import { ControlShell } from "../_control/control-shell"

interface CostForm {
  name: string
  category: string
  amount: number
  costDate: string
  budgetId: number | null
  remark: string
}

const defaultForm: CostForm = {
  name: "",
  category: "",
  amount: 0,
  costDate: new Date().toISOString().slice(0, 10),
  budgetId: null,
  remark: "",
}

export default function ProjectCostPage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { hasPermission } = usePermissions()

  const [projectId, setProjectId] = useState<number | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<ProjectCost | null>(null)
  const [form, setForm] = useState<CostForm>(defaultForm)
  const [deleting, setDeleting] = useState<ProjectCost | null>(null)

  const { data: result } = useQuery({
    queryKey: ["project-costs", projectId],
    queryFn: () => projectCostApi.list({ projectId, page: 1, pageSize: 500 }),
    enabled: !!projectId,
  })
  const items: ProjectCost[] = result?.items || []
  const totalCost: number = result?.totalCost ?? 0

  const { data: budgetResult } = useQuery({
    queryKey: ["project-budgets-options", projectId],
    queryFn: () => projectBudgetApi.list({ projectId, page: 1, pageSize: 500 }),
    enabled: !!projectId,
  })
  const budgets: ProjectBudget[] = budgetResult?.items || []
  const budgetName = (id?: number | null) =>
    id ? budgets.find((b) => b.id === id)?.name || "-" : "-"

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload: Record<string, unknown> = {
        name: form.name,
        category: form.category || undefined,
        amount: form.amount,
        costDate: form.costDate || undefined,
        budgetId: form.budgetId ?? undefined,
        remark: form.remark || undefined,
      }
      if (editing) return projectCostApi.update(editing.id, payload)
      return projectCostApi.create({ ...payload, projectId })
    },
    onSuccess: () => {
      toast.success(editing ? t("project.msg.updateSuccess") : t("project.msg.createSuccess"))
      setFormOpen(false)
      queryClient.invalidateQueries({ queryKey: ["project-costs", projectId] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.updateFail")),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => projectCostApi.remove(id),
    onSuccess: () => {
      toast.success(t("common.deleteSuccess"))
      setDeleting(null)
      queryClient.invalidateQueries({ queryKey: ["project-costs", projectId] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.deleteFail")),
  })

  const openCreate = () => {
    setEditing(null)
    setForm(defaultForm)
    setFormOpen(true)
  }

  const openEdit = (c: ProjectCost) => {
    setEditing(c)
    setForm({
      name: c.name,
      category: c.category || "",
      amount: c.amount,
      costDate: c.costDate ? c.costDate.slice(0, 10) : "",
      budgetId: c.budgetId ?? null,
      remark: c.remark || "",
    })
    setFormOpen(true)
  }

  return (
    <ControlShell
      projectId={projectId}
      onProjectChange={setProjectId}
      toolbar={
        hasPermission("project:cost:add") && (
          <Button size="sm" onClick={openCreate}>
            <Plus className="mr-1 h-4 w-4" />
            {t("project.cost.add")}
          </Button>
        )
      }
    >
      <div className="bg-card mb-3 flex items-center gap-2 rounded-lg border px-4 py-3 text-sm">
        <span className="text-muted-foreground">{t("project.cost.totalCost")}:</span>
        <span className="font-semibold">{totalCost}</span>
      </div>
      <div className="bg-card rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("project.cost.fields.name")}</TableHead>
              <TableHead>{t("project.cost.fields.category")}</TableHead>
              <TableHead>{t("project.cost.fields.amount")}</TableHead>
              <TableHead>{t("project.cost.fields.budget")}</TableHead>
              <TableHead>{t("project.cost.fields.costDate")}</TableHead>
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
              items.map((c) => (
                <TableRow key={c.id}>
                  <TableCell className="font-medium">{c.name}</TableCell>
                  <TableCell>{c.category || "-"}</TableCell>
                  <TableCell>{c.amount}</TableCell>
                  <TableCell>{budgetName(c.budgetId)}</TableCell>
                  <TableCell>{c.costDate ? c.costDate.slice(0, 10) : "-"}</TableCell>
                  <TableCell className="text-right">
                    {hasPermission("project:cost:edit") && (
                      <Button variant="ghost" size="icon" onClick={() => openEdit(c)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                    )}
                    {hasPermission("project:cost:remove") && (
                      <Button variant="ghost" size="icon" onClick={() => setDeleting(c)}>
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
            <DialogTitle>{editing ? t("project.cost.edit") : t("project.cost.add")}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <Label>{t("project.cost.fields.name")}</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder={t("project.cost.fields.name")}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label>{t("project.cost.fields.category")}</Label>
                <Input
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  placeholder={t("project.cost.fields.category")}
                />
              </div>
              <div className="grid gap-2">
                <Label>{t("project.cost.fields.amount")}</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label>{t("project.cost.fields.budget")}</Label>
                <Select
                  value={form.budgetId != null ? String(form.budgetId) : "0"}
                  onValueChange={(v: string | null) => setForm({ ...form, budgetId: v && v !== "0" ? Number(v) : null })}
                >
                  <SelectTrigger><SelectValue placeholder={t("project.cost.fields.budget")} /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">{t("project.cost.noBudget")}</SelectItem>
                    {budgets.map((b) => (
                      <SelectItem key={b.id} value={String(b.id)}>{b.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-2">
                <Label>{t("project.cost.fields.costDate")}</Label>
                <Input
                  type="date"
                  value={form.costDate}
                  onChange={(e) => setForm({ ...form, costDate: e.target.value })}
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label>{t("project.cost.fields.remark")}</Label>
              <Textarea
                value={form.remark}
                onChange={(e) => setForm({ ...form, remark: e.target.value })}
                placeholder={t("project.cost.fields.remark")}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button
              onClick={() => saveMutation.mutate()}
              disabled={!form.name || saveMutation.isPending}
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
            <AlertDialogDescription>{deleting?.name}</AlertDialogDescription>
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
