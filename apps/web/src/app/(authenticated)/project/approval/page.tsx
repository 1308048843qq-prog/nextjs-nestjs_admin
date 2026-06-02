"use client"

import { useState } from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { projectApprovalApi } from "@/lib/api"
import { usePermissions } from "@/hooks/use-permissions"
import { useCurrentPageMeta } from "@/hooks/use-current-page-meta"
import { SectionPageLayout } from "@/components/layout/components/section-page-layout"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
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
import { Check, X } from "lucide-react"
import type { ProjectApproval } from "@/types/project"

const STATUS_VARIANT: Record<number, string> = {
  0: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  1: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  2: "bg-red-500/10 text-red-600 border-red-500/20",
}

export default function ProjectApprovalPage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { hasPermission } = usePermissions()
  const { icon: PageIcon, title: pageTitle } = useCurrentPageMeta()

  const [scope, setScope] = useState<"mine" | "all">("mine")
  const [deciding, setDeciding] = useState<{ row: ProjectApproval; status: number } | null>(null)
  const [comment, setComment] = useState("")

  const { data: result } = useQuery({
    queryKey: ["project-approvals", scope],
    queryFn: () => projectApprovalApi.list({ scope, page: 1, pageSize: 500 }),
  })
  const items: ProjectApproval[] = result?.items || []

  const statusLabel = (v: number) => t(`project.approval.status.${v}`, { defaultValue: String(v) })
  const bizTypeLabel = (v: string) => t(`project.approval.bizType.${v}`, { defaultValue: v })

  const decideMutation = useMutation({
    mutationFn: () =>
      projectApprovalApi.decide(deciding!.row.id, { status: deciding!.status, comment: comment || undefined }),
    onSuccess: () => {
      toast.success(t("project.approval.decided"))
      setDeciding(null)
      setComment("")
      queryClient.invalidateQueries({ queryKey: ["project-approvals", scope] })
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.updateFail")),
  })

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title icon={PageIcon}>{pageTitle}</SectionPageLayout.Title>
      <SectionPageLayout.Content>
        <div className="space-y-4">
          <div className="bg-card flex flex-wrap items-center gap-2 rounded-lg border p-4">
            <span className="text-sm font-medium">{t("project.approval.fields.scope")}:</span>
            <Select value={scope} onValueChange={(v: string | null) => setScope((v as "mine" | "all") || "mine")}>
              <SelectTrigger className="h-9 w-48"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="mine">{t("project.approval.scope.mine")}</SelectItem>
                <SelectItem value="all">{t("project.approval.scope.all")}</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="bg-card rounded-lg border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("project.approval.fields.title")}</TableHead>
                  <TableHead>{t("project.approval.fields.bizType")}</TableHead>
                  <TableHead>{t("project.approval.fields.applicant")}</TableHead>
                  <TableHead>{t("project.approval.fields.approver")}</TableHead>
                  <TableHead>{t("project.approval.fields.status")}</TableHead>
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
                  items.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="font-medium">{row.title}</TableCell>
                      <TableCell>{bizTypeLabel(row.bizType)}</TableCell>
                      <TableCell>{row.applicantIdName || "-"}</TableCell>
                      <TableCell>{row.approverIdName || "-"}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={STATUS_VARIANT[row.status]}>
                          {statusLabel(row.status)}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {row.status === 0 && hasPermission("project:approval:decide") && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon"
                              title={t("project.approval.approve")}
                              onClick={() => { setDeciding({ row, status: 1 }); setComment("") }}
                            >
                              <Check className="h-4 w-4 text-emerald-600" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              title={t("project.approval.reject")}
                              onClick={() => { setDeciding({ row, status: 2 }); setComment("") }}
                            >
                              <X className="h-4 w-4 text-red-600" />
                            </Button>
                          </>
                        )}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>

        <Dialog open={!!deciding} onOpenChange={(o: boolean) => !o && setDeciding(null)}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>
                {deciding?.status === 1 ? t("project.approval.approve") : t("project.approval.reject")}
              </DialogTitle>
            </DialogHeader>
            <div className="grid gap-2 py-2">
              <Label>{t("project.approval.fields.comment")}</Label>
              <Textarea value={comment} onChange={(e) => setComment(e.target.value)} />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setDeciding(null)}>{t("common.cancel")}</Button>
              <Button onClick={() => decideMutation.mutate()} disabled={decideMutation.isPending}>
                {t("common.actions.confirm")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
