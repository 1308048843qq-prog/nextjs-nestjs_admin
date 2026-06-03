"use client"

import { useState } from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { projectMemberApi } from "@/lib/api"
import { useDict } from "@/hooks/use-dict"
import { usePermissions } from "@/hooks/use-permissions"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog"
import { Plus, Crown, Trash2 } from "lucide-react"
import type { ProjectMember } from "@/types/project"
import type { SysUser } from "@/types/system"

interface MembersTabProps {
  projectId: number
  users: SysUser[]
  onMutated: () => void
}

export function MembersTab({ projectId, users, onMutated }: MembersTabProps) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { dict: roleDict, getLabel: roleLabel } = useDict("project_member_role")
  const { hasPermission } = usePermissions()
  const canManage = hasPermission("project:member:create")

  const [addOpen, setAddOpen] = useState(false)
  const [selUser, setSelUser] = useState<string>("")
  const [selRole, setSelRole] = useState<string>("2")
  const [selRate, setSelRate] = useState<string>("0")

  const { data: members = [] } = useQuery<ProjectMember[]>({
    queryKey: ["project-members", projectId],
    queryFn: () => projectMemberApi.list(projectId),
  })

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["project-members", projectId] })
    onMutated()
  }

  const addMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => projectMemberApi.create(data),
    onSuccess: () => {
      toast.success(t("project.msg.memberAdded"))
      setAddOpen(false)
      setSelUser("")
      setSelRole("2")
      setSelRate("0")
      invalidate()
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.actionFail")),
  })

  const setOwnerMutation = useMutation({
    mutationFn: (userId: number) => projectMemberApi.setOwner(projectId, userId),
    onSuccess: () => {
      toast.success(t("project.msg.ownerSet"))
      invalidate()
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.actionFail")),
  })

  const rateMutation = useMutation({
    mutationFn: ({ id, costRate }: { id: number; costRate: number }) =>
      projectMemberApi.update(id, { costRate }),
    onSuccess: () => {
      toast.success(t("project.msg.rateUpdated"))
      invalidate()
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.actionFail")),
  })

  const removeMutation = useMutation({
    mutationFn: (id: number) => projectMemberApi.remove(id),
    onSuccess: () => {
      toast.success(t("common.deleteSuccess"))
      invalidate()
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.deleteFail")),
  })

  const memberUserIds = new Set(members.map((m) => m.userId))
  const candidates = users.filter((u) => !memberUserIds.has(u.id))

  const handleAdd = () => {
    if (!selUser) {
      toast.error(t("project.placeholder.selectUser"))
      return
    }
    addMutation.mutate({
      projectId,
      userId: Number(selUser),
      roleType: Number(selRole),
      costRate: Number(selRate) || 0,
    })
  }

  return (
    <div className="space-y-4">
      {canManage && (
        <div className="flex justify-end">
          <Button size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" />
            {t("project.member.add")}
          </Button>
        </div>
      )}
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("project.member.user")}</TableHead>
              <TableHead className="text-center">{t("project.member.role")}</TableHead>
              <TableHead className="text-center">{t("project.member.costRate")}</TableHead>
              <TableHead>{t("project.member.joinedAt")}</TableHead>
              {canManage && <TableHead className="text-center">{t("common.operation")}</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {members.length ? (
              members.map((m) => (
                <TableRow key={m.id}>
                  <TableCell className="font-medium">
                    {m.nickName || m.userName || `#${m.userId}`}
                  </TableCell>
                  <TableCell className="text-center">
                    <Badge variant={m.roleType === 1 ? "default" : "secondary"} className="text-xs">
                      {roleLabel(m.roleType)}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center">
                    {canManage ? (
                      <Input
                        type="number"
                        min={0}
                        defaultValue={m.costRate}
                        className="mx-auto h-7 w-24"
                        onBlur={(e) => {
                          const v = Number(e.target.value)
                          if (!Number.isNaN(v) && v !== m.costRate) {
                            rateMutation.mutate({ id: m.id, costRate: v })
                          }
                        }}
                      />
                    ) : (
                      m.costRate
                    )}
                  </TableCell>
                  <TableCell>
                    {m.joinedAt ? new Date(m.joinedAt).toLocaleDateString("zh-CN") : "-"}
                  </TableCell>
                  {canManage && (
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        {m.roleType !== 1 && (
                          <Button variant="ghost" size="sm" className="h-7"
                            onClick={() => setOwnerMutation.mutate(m.userId)}>
                            <Crown className="mr-1 h-3.5 w-3.5" />
                            {t("project.member.setOwner")}
                          </Button>
                        )}
                        {m.roleType !== 1 && (
                          <Button variant="ghost" size="icon" className="text-destructive h-7 w-7"
                            onClick={() => removeMutation.mutate(m.id)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={canManage ? 5 : 4} className="h-20 text-center text-muted-foreground">
                  {t("common.noData")}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader>
            <DialogTitle>{t("project.member.add")}</DialogTitle>
            <DialogDescription>{t("project.member.addDesc")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div className="space-y-1.5">
              <Label>{t("project.member.user")}</Label>
              <Select value={selUser} onValueChange={(v: string | null) => setSelUser(v ?? "")}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={t("project.placeholder.selectUser")} />
                </SelectTrigger>
                <SelectContent>
                  {candidates.map((u) => (
                    <SelectItem key={u.id} value={String(u.id)}>
                      {u.nickname || u.username}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("project.member.role")}</Label>
              <Select value={selRole} onValueChange={(v: string | null) => setSelRole(v ?? "2")}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {roleDict.map((d) => (
                    <SelectItem key={d.dictValue} value={d.dictValue}>
                      {t(d.dictLabel)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>{t("project.member.costRate")}</Label>
              <Input
                type="number"
                min={0}
                value={selRate}
                onChange={(e) => setSelRate(e.target.value)}
                placeholder={t("project.member.costRateHint")}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>
              {t("common.actions.cancel")}
            </Button>
            <Button onClick={handleAdd} disabled={addMutation.isPending}>
              {t("common.actions.confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
