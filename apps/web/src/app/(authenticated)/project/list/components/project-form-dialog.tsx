"use client"

import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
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
import { DateTimePicker } from "@/components/ui/date-time-picker"
import { useDict } from "@/hooks/use-dict"
import { useQuery } from "@tanstack/react-query"
import { projectGroupApi } from "@/lib/api"
import type { SysUser } from "@/types/system"
import type { ProjectGroup } from "@/types/project"

export interface ProjectFormData {
  projectNo: string
  name: string
  projectType: string
  priority: number
  status: number
  ownerId: number | null
  groupId: number | null
  description: string
  planStart: string
  planEnd: string
  remark: string
}

interface ProjectFormDialogProps {
  open: boolean
  setOpen: (open: boolean) => void
  isEdit: boolean
  formData: ProjectFormData
  setFormData: React.Dispatch<React.SetStateAction<ProjectFormData>>
  users: SysUser[]
  onSubmit: () => void
  isPending: boolean
}

export function ProjectFormDialog({
  open,
  setOpen,
  isEdit,
  formData,
  setFormData,
  users,
  onSubmit,
  isPending,
}: ProjectFormDialogProps) {
  const { t } = useTranslation()
  const { dict: typeDict } = useDict("project_type")
  const { dict: priorityDict } = useDict("project_priority")
  const { dict: statusDict } = useDict("project_status")
  const { data: groups = [] } = useQuery<ProjectGroup[]>({
    queryKey: ["project-group-flat"],
    queryFn: () => projectGroupApi.list(),
  })

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-[560px]">
        <DialogHeader>
          <DialogTitle>{isEdit ? t("project.edit") : t("project.add")}</DialogTitle>
          <DialogDescription>{t("project.formDesc")}</DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-4 py-2">
          <div className="col-span-2 space-y-1.5">
            <Label>{t("project.fields.name")} *</Label>
            <Input
              value={formData.name}
              placeholder={t("project.placeholder.name")}
              onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label>{t("project.fields.projectNo")}</Label>
            <Input
              value={formData.projectNo}
              placeholder={t("project.placeholder.projectNo")}
              disabled={isEdit}
              onChange={(e) => setFormData((p) => ({ ...p, projectNo: e.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label>{t("project.fields.type")}</Label>
            <Select
              value={formData.projectType}
              onValueChange={(v: string | null) => setFormData((p) => ({ ...p, projectType: v ?? "" }))}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t("project.placeholder.select")} />
              </SelectTrigger>
              <SelectContent>
                {typeDict.map((d) => (
                  <SelectItem key={d.dictValue} value={d.dictValue}>
                    {t(d.dictLabel)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>{t("project.fields.priority")}</Label>
            <Select
              value={String(formData.priority)}
              onValueChange={(v: string | null) => setFormData((p) => ({ ...p, priority: Number(v) }))}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {priorityDict.map((d) => (
                  <SelectItem key={d.dictValue} value={d.dictValue}>
                    {t(d.dictLabel)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {isEdit && (
            <div className="space-y-1.5">
              <Label>{t("project.fields.status")}</Label>
              <Select
                value={String(formData.status)}
                onValueChange={(v: string | null) => setFormData((p) => ({ ...p, status: Number(v) }))}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {statusDict.map((d) => (
                    <SelectItem key={d.dictValue} value={d.dictValue}>
                      {t(d.dictLabel)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="space-y-1.5">
            <Label>{t("menuTitles.projectGroup")}</Label>
            <Select
              value={formData.groupId != null ? String(formData.groupId) : "none"}
              onValueChange={(v: string | null) =>
                setFormData((p) => ({ ...p, groupId: v && v !== "none" ? Number(v) : null }))
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t("project.placeholder.select")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">{t("project.group.root")}</SelectItem>
                {groups.map((g) => (
                  <SelectItem key={g.id} value={String(g.id)}>
                    {g.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>{t("project.fields.owner")}</Label>
            <Select
              value={formData.ownerId != null ? String(formData.ownerId) : ""}
              onValueChange={(v: string | null) =>
                setFormData((p) => ({ ...p, ownerId: v ? Number(v) : null }))
              }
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
            <Label>{t("project.fields.planStart")}</Label>
            <DateTimePicker
              value={formData.planStart}
              onChange={(val) => setFormData((p) => ({ ...p, planStart: val }))}
              className="w-full"
            />
          </div>
          <div className="space-y-1.5">
            <Label>{t("project.fields.planEnd")}</Label>
            <DateTimePicker
              value={formData.planEnd}
              onChange={(val) => setFormData((p) => ({ ...p, planEnd: val }))}
              className="w-full"
            />
          </div>
          <div className="col-span-2 space-y-1.5">
            <Label>{t("project.fields.description")}</Label>
            <Textarea
              value={formData.description}
              placeholder={t("project.placeholder.description")}
              onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
              rows={3}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            {t("common.actions.cancel")}
          </Button>
          <Button onClick={onSubmit} disabled={isPending}>
            {t("common.actions.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
