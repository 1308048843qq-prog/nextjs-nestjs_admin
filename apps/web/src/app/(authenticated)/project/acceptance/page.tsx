"use client"

import { useState } from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { projectAcceptanceApi, sysUserApi } from "@/lib/api"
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
import { Plus, Pencil, Trash2, ClipboardCheck } from "lucide-react"
import type { ProjectAcceptance } from "@/types/project"
import { ControlShell } from "../_control/control-shell"

const CONCLUSION_VARIANT: Record<number, string> = {
  0: "bg-muted text-muted-foreground border-transparent",
  1: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  2: "bg-red-500/10 text-red-600 border-red-500/20",
}

interface AcceptanceForm {
  title: string
  content: string
  acceptorId: number | null
}

const defaultForm: AcceptanceForm = { title: "", content: "", acceptorId: null }

export default function ProjectAcceptancePage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { hasPermission } = usePermissions()

  const [projectId, setProjectId] = useState<number | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<ProjectAcceptance | null>(null)
  const [form, setForm] = useState<AcceptanceForm>(defaultForm)
  const [deleting, setDeleting] = useState<ProjectAcceptance | null>(null)
  const [deciding, setDeciding] = useState<ProjectAcceptance | null>(null)
  const [conclusion, setConclusion] = useState(1)
  const [decideContent, setDecideContent] = useState("")

  const { data: result } = useQuery({
    queryKey: ["project-acceptances", projectId],
    queryFn: () => projectAcceptanceApi.list({ projectId, page: 1, pageSize: 500 }),
    enabled: !!projectId,
  })
  const items: ProjectAcceptance[] = result?.items || []

  const { data: usersResult } = useQuery({
    queryKey: ["project-user-options"],
    queryFn: () => sysUserApi.list({ page: 1, pageSize: 1000 }),
  })
  const users = usersResult?.items || []

  const conclusionLabel = (v: number) => t(`project.acceptance.conclusion.${v}`, { defaultValue: String(v) })

  const saveMutation = useMutation({
    mutationFn: () => {
      const payload: Record<string, unknown> = {
        title: form.title,
        content: form.content || undefined,
        acceptorId: form.acceptorId ?? undefined,
      }
      if (editing) return projectAcceptanceApi.update(editing.id, payload)
      return projectAcceptanceApi.create({ ...payload, projectId })
    },
    onSuccess: () => {
      toast.success(editing ? t("project.msg.updateSuccess") : t("project.msg.createSuccess"))
      setFormOpen(false)
      queryClient.invalidateQueries({ queryKey: ["project-acceptances", projectId] })
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.updateFail")),
  })

  const decideMutation = useMutation({
    mutationFn: () =>
      projectAcceptanceApi.decide(deciding!.id, { conclusion, content: decideContent || undefined }),
    onSuccess: () => {
      toast.success(t("project.acceptance.decided"))
      setDeciding(null)
      queryClient.invalidateQueries({ queryKey: ["project-acceptances", projectId] })
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.updateFail")),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => projectAcceptanceApi.remove(id),
    onSuccess: () => {
      toast.success(t("common.deleteSuccess"))
      setDeleting(null)
      queryClient.invalidateQueries({ queryKey: ["project-acceptances", projectId] })
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.deleteFail")),
  })

  const openCreate = () => {
    setEditing(null)
    setForm(defaultForm)
    setFormOpen(true)
  }

  const openEdit = (a: ProjectAcceptance) => {
    setEditing(a)
    setForm({ title: a.title, content: a.content || "", acceptorId: a.acceptorId ?? null })
    setFormOpen(true)
  }

  return (
    <ControlShell
      projectId={projectId}
      onProjectChange={setProjectId}
      toolbar={
        hasPermission("project:acceptance:add") && (
          <Button size="sm" onClick={openCreate}>
            <Plus className="mr-1 h-4 w-4" />
            {t("project.acceptance.add")}
          </Button>
        )
      }
    >
      <div className="bg-card rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("project.acceptance.fields.title")}</TableHead>
              <TableHead>{t("project.acceptance.fields.conclusion")}</TableHead>
              <TableHead>{t("project.acceptance.fields.acceptor")}</TableHead>
              <TableHead>{t("project.acceptance.fields.acceptedAt")}</TableHead>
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
              items.map((a) => (
                <TableRow key={a.id}>
                  <TableCell className="font-medium">{a.title}</TableCell>
                  <TableCell>
                    <Badge variant="outline" className={CONCLUSION_VARIANT[a.conclusion]}>
                      {conclusionLabel(a.conclusion)}
                    </Badge>
                  </TableCell>
                  <TableCell>{a.acceptorIdName || "-"}</TableCell>
                  <TableCell>{a.acceptedAt ? a.acceptedAt.slice(0, 10) : "-"}</TableCell>
                  <TableCell className="text-right">
                    {a.conclusion === 0 && hasPermission("project:acceptance:edit") && (
                      <Button
                        variant="ghost"
                        size="icon"
                        title={t("project.acceptance.decide")}
                        onClick={() => { setDeciding(a); setConclusion(1); setDecideContent("") }}
                      >
                        <ClipboardCheck className="h-4 w-4" />
                      </Button>
                    )}
                    {hasPermission("project:acceptance:edit") && (
                      <Button variant="ghost" size="icon" onClick={() => openEdit(a)}>
                        <Pencil className="h-4 w-4" />
                      </Button>
                    )}
                    {hasPermission("project:acceptance:remove") && (
                      <Button variant="ghost" size="icon" onClick={() => setDeleting(a)}>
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
            <DialogTitle>{editing ? t("project.acceptance.edit") : t("project.acceptance.add")}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <Label>{t("project.acceptance.fields.title")}</Label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label>{t("project.acceptance.fields.content")}</Label>
              <Textarea value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
            </div>
            <div className="grid gap-2">
              <Label>{t("project.acceptance.fields.acceptor")}</Label>
              <Select
                value={form.acceptorId != null ? String(form.acceptorId) : ""}
                onValueChange={(v: string | null) => setForm({ ...form, acceptorId: v ? Number(v) : null })}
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
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)}>{t("common.cancel")}</Button>
            <Button onClick={() => saveMutation.mutate()} disabled={!form.title || saveMutation.isPending}>
              {t("common.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!deciding} onOpenChange={(o: boolean) => !o && setDeciding(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t("project.acceptance.decide")}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid gap-2">
              <Label>{t("project.acceptance.fields.conclusion")}</Label>
              <Select value={String(conclusion)} onValueChange={(v: string | null) => setConclusion(Number(v))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">{conclusionLabel(1)}</SelectItem>
                  <SelectItem value="2">{conclusionLabel(2)}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label>{t("project.acceptance.fields.content")}</Label>
              <Textarea value={decideContent} onChange={(e) => setDecideContent(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeciding(null)}>{t("common.cancel")}</Button>
            <Button onClick={() => decideMutation.mutate()} disabled={decideMutation.isPending}>
              {t("common.actions.confirm")}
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
