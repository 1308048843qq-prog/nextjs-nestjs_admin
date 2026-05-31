"use client"

import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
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
import { statusKey } from "@/lib/i18n-enums"
import type { SysTenant } from "@/types/system"

interface TenantFormData {
  tenantName: string
  tenantCode: string
  contactName: string
  contactPhone: string
  status: number
  remark: string
}

interface TenantDialogsProps {
  formOpen: boolean
  setFormOpen: (open: boolean) => void
  editingTenant: SysTenant | null
  formData: TenantFormData
  setFormData: React.Dispatch<React.SetStateAction<TenantFormData>>
  onSubmit: () => void
  isPending: boolean

  // Delete Dialog
  deleteDialogOpen: boolean
  setDeleteDialogOpen: (open: boolean) => void
  deletingTenant: SysTenant | null
  onConfirmDelete: () => void
  deletePending: boolean
}

export function TenantDialogs({
  formOpen,
  setFormOpen,
  editingTenant,
  formData,
  setFormData,
  onSubmit,
  isPending,

  deleteDialogOpen,
  setDeleteDialogOpen,
  deletingTenant,
  onConfirmDelete,
  deletePending,
}: TenantDialogsProps) {
  const { t } = useTranslation()
  return (
    <>
      {/* 新增/编辑弹窗 */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>
              {editingTenant ? t("system.tenant.edit") : t("system.tenant.add")}
            </DialogTitle>
            <DialogDescription>
              {editingTenant ? t("system.tenant.editDesc") : t("system.tenant.addDesc")}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="mb-1.5 block">
                  {t("system.tenant.fields.tenantName")} <span className="text-destructive">*</span>
                </Label>
                <Input
                  value={formData.tenantName}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, tenantName: e.target.value }))
                  }
                  placeholder={t("common.inputPlaceholder")}
                />
              </div>
              <div>
                <Label className="mb-1.5 block">
                  {t("system.tenant.fields.tenantCode")} <span className="text-destructive">*</span>
                </Label>
                <Input
                  value={formData.tenantCode}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, tenantCode: e.target.value }))
                  }
                  placeholder={t("common.inputPlaceholder")}
                  disabled={!!editingTenant}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="mb-1.5 block">{t("system.tenant.fields.contactName")}</Label>
                <Input
                  value={formData.contactName}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, contactName: e.target.value }))
                  }
                  placeholder={t("common.inputPlaceholder")}
                />
              </div>
              <div>
                <Label className="mb-1.5 block">{t("system.tenant.fields.contactPhone")}</Label>
                <Input
                  value={formData.contactPhone}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, contactPhone: e.target.value }))
                  }
                  placeholder={t("common.inputPlaceholder")}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="mb-1.5 block">{t("system.tenant.fields.status")}</Label>
                <div className="flex items-center gap-3 pt-2">
                  <Switch
                    checked={formData.status === 1}
                    onCheckedChange={(c) =>
                      setFormData((p) => ({ ...p, status: c ? 1 : 0 }))
                    }
                  />
                  <span className="text-sm">{t(statusKey(formData.status))}</span>
                </div>
              </div>
            </div>
            <div>
              <Label className="mb-1.5 block">{t("system.tenant.fields.remark")}</Label>
              <Input
                value={formData.remark}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, remark: e.target.value }))
                }
                placeholder={t("common.inputPlaceholder")}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              {t("common.actions.cancel")}
            </Button>
            <Button onClick={onSubmit} disabled={isPending}>
              {isPending ? t("common.saving") : t("common.actions.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 删除确认 */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("common.confirmDeleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("common.confirmDelete")}{t("system.tenant.fields.tenantName")}: {deletingTenant?.tenantName}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.actions.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90"
              onClick={onConfirmDelete}
              disabled={deletePending}
            >
              {deletePending ? t("common.deleting") : t("common.confirmDeleteTitle")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
