"use client"

import { useState } from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { projectBudgetApi } from "@/lib/api"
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
import type { ProjectBudget, ProjectBudgetSummary } from "@/types/project"
import { ControlShell } from "../_control/control-shell"

interface BudgetForm {
  name: string
  category: string
  amount: number
  remark: string
}

const defaultForm: BudgetForm = {
  name: "",
  category: "",
  amount: 0,
  remark: "",
}

export default function ProjectBudgetPage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { hasPermission } = usePermissions()

  const [projectId, setProjectId] = useState<number | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<ProjectBudget | null>(null)
  const [form, setForm] = useState<BudgetForm>(defaultForm)
  const [deleting, setDeleting] = useState<ProjectBudget | null>(null)

  const { data: result } = useQuery({
    queryKey: ["project-budgets", projectId],
    queryFn: () => projectBudgetApi.list({ projectId, page: 1, pageSize: 500 }),
    enabled: !!projectId,
  })
  const items: ProjectBudget[] = result?.items || []

  const { data: summary } = useQuery<ProjectBudgetSummary>({
    queryKey: ["project-budget-summary", projectId],
    queryFn: () => projectBudgetApi.summary(projectId as number),
    enabled: !!projectId,
  })

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload: Record<string, unknown> = {
        name: form.name,
        category: form.category || undefined,
        amount: form.amount,
        remark: form.remark || undefined,
      }
      if (editing) return projectBudgetApi.update(editing.id, payload)
      return projectBudgetApi.create({ ...payload, projectId })
    },
    onSuccess: () => {
      toast.success(editing ? t("project.msg.updateSuccess") : t("project.msg.createSuccess"))
      setFormOpen(false)
      queryClient.invalidateQueries({ queryKey: ["project-budgets", projectId] })
      queryClient.invalidateQueries({ queryKey: ["project-budget-summary", projectId] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.updateFail")),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => projectBudgetApi.remove(id),
    onSuccess: () => {
      toast.success(t("common.deleteSuccess"))
      setDeleting(null)
      queryClient.invalidateQueries({ queryKey: ["project-budgets", projectId] })
      queryClient.invalidateQueries({ queryKey: ["project-budget-summary", projectId] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.deleteFail")),
  })

  const openCreate = () => {
    setEditing(null)
    setForm(defaultForm)
    setFormOpen(true)
  }

  const openEdit = (b: ProjectBudget) => {
    setEditing(b)
    setForm({
      name: b.name,
      category: b.category || "",
      amount: b.amount,
      remark: b.remark || "",
    })
    setFormOpen(true)
  }

  return (
    <ControlShell
      projectId={projectId}
      onProjectChange={setProjectId}
      toolbar={
        hasPermission("project:budget:add") && (
          <Button size="sm" onClick={openCreate}>
            <Plus className="mr-1 h-4 w-4" />
            {t("project.budget.add")}
          </Button>
        )
      }
    >
      {summary && (
        <div className="mb-3 grid grid-cols-2 gap-3 md:grid-cols-4">
          <div className="bg-card rounded-lg border p-4">
            <div className="text-muted-foreground text-xs">{t("project.budget.summary.totalBudget")}</div>
            <div className="mt-1 text-lg font-semibold">{summary.totalBudget}</div>
          </div>
          <div className="bg-card rounded-lg border p-4">
            <div className="text-muted-foreground text-xs">{t("project.budget.summary.totalCost")}</div>
            <div className="mt-1 text-lg font-semibold">{summary.totalCost}</div>
          </div>
          <div className="bg-card rounded-lg border p-4">
            <div className="text-muted-foreground text-xs">{t("project.budget.summary.variance")}</div>
            <div className={`mt-1 text-lg font-semibold ${summary.variance < 0 ? "text-red-600" : "text-emerald-600"}`}>
              {summary.variance}
            </div>
          </div>
          <div className="bg-card rounded-lg border p-4">
            <div className="text-muted-foreground text-xs">{t("project.budget.summary.usageRate")}</div>
            <div className="mt-1 flex items-center gap-2">
              <span className="text-lg font-semibold">{summary.usageRate}%</span>
              {summary.overBudget && (
                <Badge variant="outline" className="border-red-500/20 bg-red-500/10 text-red-600">
                  {t("project.budget.summary.overBudget")}
                </Badge>
              )}
            </div>
          </div>
        </div>
      )}
      <div className="bg-card rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("project.budget.fields.name")}</TableHead>
              <TableHead>{t("project.budget.fields.category")}</TableHead>
              <TableHead>{t("project.budget.fields.amount")}</TableHead>
              <TableHead>{t("project.budget.fields.remark")}</TableHead>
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
              items.map((b) => (
                <TableRow key={b.id}>
                  <TableCell className="font-medium">{b.name}</TableCell>
                  <TableCell>{b.category || "-"}</TableCell>
                  <TableCell>{b.amount}</TableCell>
                  <TableCell className="max-w-xs truncate">{b.remark || "-"}</TableCell>
                  <TableCell className="text-right">
                    {hasPermission("project:budget:edit") && (
                      <Button variant="ghost" size="icon" onClick={() => openEdit(b)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                    )}
                    {hasPermission("project:budget:remove") && (
                      <Button variant="ghost" size="icon" onClick={() => setDeleting(b)}>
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
            <DialogTitle>{editing ? t("project.budget.edit") : t("project.budget.add")}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <Label>{t("project.budget.fields.name")}</Label>
              <Input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder={t("project.budget.fields.name")}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-2">
                <Label>{t("project.budget.fields.category")}</Label>
                <Input
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  placeholder={t("project.budget.fields.category")}
                />
              </div>
              <div className="grid gap-2">
                <Label>{t("project.budget.fields.amount")}</Label>
                <Input
                  type="number"
                  min={0}
                  value={form.amount}
                  onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label>{t("project.budget.fields.remark")}</Label>
              <Textarea
                value={form.remark}
                onChange={(e) => setForm({ ...form, remark: e.target.value })}
                placeholder={t("project.budget.fields.remark")}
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
