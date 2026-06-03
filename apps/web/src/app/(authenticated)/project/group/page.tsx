"use client"

import { useMemo, useState } from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { projectGroupApi } from "@/lib/api"
import { useCurrentPageMeta } from "@/hooks/use-current-page-meta"
import { usePermissions } from "@/hooks/use-permissions"
import { SectionPageLayout } from "@/components/layout/components/section-page-layout"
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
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
import {
  ChevronRight,
  ChevronDown,
  Plus,
  Edit,
  Trash2,
  FolderTree,
  FolderPlus,
} from "lucide-react"
import type { ProjectGroup } from "@/types/project"

interface GroupFormData {
  name: string
  parentId: number | null
  sort: number
  remark: string
}

const emptyForm: GroupFormData = { name: "", parentId: null, sort: 0, remark: "" }

export default function ProjectGroupPage() {
  const { t } = useTranslation()
  const { icon: PageIcon, title: pageTitle } = useCurrentPageMeta()
  const queryClient = useQueryClient()
  const { hasPermission } = usePermissions()
  const canManage = hasPermission("project:group:add")

  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<ProjectGroup | null>(null)
  const [form, setForm] = useState<GroupFormData>(emptyForm)
  const [deleting, setDeleting] = useState<ProjectGroup | null>(null)
  const [expanded, setExpanded] = useState<Set<number>>(new Set())

  const { data: tree = [] } = useQuery<ProjectGroup[]>({
    queryKey: ["project-group-tree"],
    queryFn: () => projectGroupApi.tree(),
  })

  const { data: flat = [] } = useQuery<ProjectGroup[]>({
    queryKey: ["project-group-flat"],
    queryFn: () => projectGroupApi.list(),
  })

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["project-group-tree"] })
    queryClient.invalidateQueries({ queryKey: ["project-group-flat"] })
  }

  const saveMutation = useMutation({
    mutationFn: (payload: { id?: number; data: Record<string, unknown> }) =>
      payload.id
        ? projectGroupApi.update(payload.id, payload.data)
        : projectGroupApi.create(payload.data),
    onSuccess: () => {
      toast.success(editing ? t("project.msg.updateSuccess") : t("project.msg.createSuccess"))
      setOpen(false)
      setEditing(null)
      invalidate()
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.actionFail")),
  })

  const removeMutation = useMutation({
    mutationFn: (id: number) => projectGroupApi.remove(id),
    onSuccess: () => {
      toast.success(t("common.deleteSuccess"))
      setDeleting(null)
      invalidate()
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.deleteFail")),
  })

  // 编辑时排除自身及其子孙作为可选上级，避免成环
  const descendantIds = useMemo(() => {
    if (!editing) return new Set<number>()
    const ids = new Set<number>([editing.id])
    const collect = (nodes: ProjectGroup[]) => {
      for (const n of nodes) {
        if (ids.has(n.parentId ?? -1)) ids.add(n.id)
      }
    }
    // 多趟收集，保证多层子孙都被纳入
    for (let i = 0; i < flat.length; i++) collect(flat)
    return ids
  }, [editing, flat])

  const parentOptions = flat.filter((g) => !descendantIds.has(g.id))

  const handleAddRoot = () => {
    setEditing(null)
    setForm(emptyForm)
    setOpen(true)
  }

  const handleAddChild = (parent: ProjectGroup) => {
    setEditing(null)
    setForm({ ...emptyForm, parentId: parent.id })
    setExpanded((s) => new Set(s).add(parent.id))
    setOpen(true)
  }

  const handleEdit = (group: ProjectGroup) => {
    setEditing(group)
    setForm({
      name: group.name,
      parentId: group.parentId ?? null,
      sort: group.sort ?? 0,
      remark: group.remark ?? "",
    })
    setOpen(true)
  }

  const handleSubmit = () => {
    if (!form.name.trim()) {
      toast.error(t("project.group.placeholder.name"))
      return
    }
    const data: Record<string, unknown> = {
      name: form.name.trim(),
      parentId: form.parentId ?? undefined,
      sort: form.sort,
      remark: form.remark || undefined,
    }
    if (editing) saveMutation.mutate({ id: editing.id, data })
    else saveMutation.mutate({ data })
  }

  const toggle = (id: number) =>
    setExpanded((s) => {
      const next = new Set(s)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const renderNode = (node: ProjectGroup, depth: number): React.ReactNode => {
    const children = node.children ?? []
    const hasChildren = children.length > 0
    const isOpen = expanded.has(node.id)
    return (
      <div key={node.id}>
        <div
          className="hover:bg-muted/50 group flex items-center gap-2 rounded-md px-2 py-2"
          style={{ paddingLeft: `${depth * 20 + 8}px` }}
        >
          <button
            type="button"
            onClick={() => hasChildren && toggle(node.id)}
            className="text-muted-foreground flex size-5 items-center justify-center"
          >
            {hasChildren ? (
              isOpen ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />
            ) : (
              <span className="size-1.5 rounded-full bg-current opacity-40" />
            )}
          </button>
          <FolderTree className="text-muted-foreground size-4 shrink-0" />
          <span className="font-medium">{node.name}</span>
          <Badge variant="outline" className="ml-1 text-xs">
            {t("project.group.fields.projectCount")}: {node.projectCount ?? 0}
          </Badge>
          {canManage && (
            <div className="ml-auto flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
              <Button variant="ghost" size="icon" className="size-7" onClick={() => handleAddChild(node)}>
                <FolderPlus className="size-3.5" />
              </Button>
              <Button variant="ghost" size="icon" className="size-7" onClick={() => handleEdit(node)}>
                <Edit className="size-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="text-destructive size-7"
                onClick={() => setDeleting(node)}
              >
                <Trash2 className="size-3.5" />
              </Button>
            </div>
          )}
        </div>
        {hasChildren && isOpen && (
          <div>{children.map((c) => renderNode(c, depth + 1))}</div>
        )}
      </div>
    )
  }

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title icon={PageIcon}>{pageTitle}</SectionPageLayout.Title>
      <SectionPageLayout.Content>
        <div className="mb-3 flex items-center justify-between">
          <p className="text-muted-foreground text-sm">{t("project.group.formDesc")}</p>
          {canManage && (
            <Button size="sm" onClick={handleAddRoot}>
              <Plus className="mr-1.5 size-4" />
              {t("project.group.add")}
            </Button>
          )}
        </div>
        <div className="bg-card rounded-lg border p-2">
          {tree.length ? (
            tree.map((node) => renderNode(node, 0))
          ) : (
            <div className="text-muted-foreground flex h-24 items-center justify-center text-sm">
              {t("common.noData")}
            </div>
          )}
        </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-[460px]">
          <DialogHeader>
            <DialogTitle>{editing ? t("project.group.edit") : t("project.group.add")}</DialogTitle>
            <DialogDescription>{t("project.group.formDesc")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>{t("project.group.fields.name")} *</Label>
              <Input
                value={form.name}
                placeholder={t("project.group.placeholder.name")}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t("project.group.fields.parent")}</Label>
              <Select
                value={form.parentId != null ? String(form.parentId) : "root"}
                onValueChange={(v: string | null) =>
                  setForm((p) => ({ ...p, parentId: v && v !== "root" ? Number(v) : null }))
                }
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="root">{t("project.group.root")}</SelectItem>
                  {parentOptions.map((g) => (
                    <SelectItem key={g.id} value={String(g.id)}>
                      {g.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("project.group.fields.sort")}</Label>
              <Input
                type="number"
                value={form.sort}
                onChange={(e) => setForm((p) => ({ ...p, sort: Number(e.target.value) || 0 }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label>{t("project.group.fields.remark")}</Label>
              <Textarea
                value={form.remark}
                placeholder={t("project.group.placeholder.remark")}
                rows={2}
                onChange={(e) => setForm((p) => ({ ...p, remark: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>
              {t("common.cancel")}
            </Button>
            <Button onClick={handleSubmit} disabled={saveMutation.isPending}>
              {t("common.confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={(o) => { if (!o) setDeleting(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("project.group.deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("project.group.deleteConfirm", { name: deleting?.name })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleting && removeMutation.mutate(deleting.id)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {t("common.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
