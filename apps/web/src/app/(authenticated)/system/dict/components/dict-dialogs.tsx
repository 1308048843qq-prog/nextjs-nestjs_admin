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
import type { SysDictType, SysDictData } from "@/types/system"

interface DictDialogsProps {
  // 字典类型
  typeFormOpen: boolean
  setTypeFormOpen: (open: boolean) => void
  editingType: SysDictType | null
  typeFormData: {
    dictName: string
    dictType: string
    status: number
    remark: string
  }
  setTypeFormData: React.Dispatch<
    React.SetStateAction<{
      dictName: string
      dictType: string
      status: number
      remark: string
    }>
  >
  onSaveType: () => void
  isSavingType: boolean

  // 删除字典类型
  typeDeleteOpen: boolean
  setTypeDeleteOpen: (open: boolean) => void
  deletingType: SysDictType | null
  onConfirmDeleteType: () => void
  isDeletingType: boolean

  // 字典数据
  dataFormOpen: boolean
  setDataFormOpen: (open: boolean) => void
  editingData: SysDictData | null
  dataFormData: {
    sort: number
    dictLabel: string
    dictValue: string
    dictTypeId: number
    status: number
    remark: string
  }
  setDataFormData: React.Dispatch<
    React.SetStateAction<{
      sort: number
      dictLabel: string
      dictValue: string
      dictTypeId: number
      status: number
      remark: string
    }>
  >
  onSaveData: () => void
  isSavingData: boolean
  currentDictType: SysDictType | null

  // 删除字典数据
  dataDeleteOpen: boolean
  setDataDeleteOpen: (open: boolean) => void
  deletingData: SysDictData | null
  onConfirmDeleteData: () => void
  isDeletingData: boolean
}

export function DictDialogs({
  typeFormOpen,
  setTypeFormOpen,
  editingType,
  typeFormData,
  setTypeFormData,
  onSaveType,
  isSavingType,

  typeDeleteOpen,
  setTypeDeleteOpen,
  deletingType,
  onConfirmDeleteType,
  isDeletingType,

  dataFormOpen,
  setDataFormOpen,
  editingData,
  dataFormData,
  setDataFormData,
  onSaveData,
  isSavingData,
  currentDictType,

  dataDeleteOpen,
  setDataDeleteOpen,
  deletingData,
  onConfirmDeleteData,
  isDeletingData,
}: DictDialogsProps) {
  const { t } = useTranslation()
  return (
    <>
      {/* 字典类型新增/编辑弹窗 */}
      <Dialog open={typeFormOpen} onOpenChange={setTypeFormOpen}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>
              {editingType
                ? t("system.dict.type.edit")
                : t("system.dict.type.addNew")}
            </DialogTitle>
            <DialogDescription>{t("system.dict.type.addDesc")}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div>
              <Label className="mb-1.5 block">
                {t("system.dict.type.fields.dictName")} <span className="text-destructive">*</span>
              </Label>
              <Input
                value={typeFormData.dictName}
                onChange={(e) =>
                  setTypeFormData((p) => ({ ...p, dictName: e.target.value }))
                }
                placeholder={t("system.dict.type.placeholder.dictName")}
              />
            </div>
            <div>
              <Label className="mb-1.5 block">
                {t("system.dict.type.fields.dictType")} <span className="text-destructive">*</span>
              </Label>
              <Input
                value={typeFormData.dictType}
                onChange={(e) =>
                  setTypeFormData((p) => ({ ...p, dictType: e.target.value }))
                }
                placeholder={t("system.dict.type.placeholder.dictType")}
                disabled={!!editingType}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="mb-1.5 block">{t("system.dict.type.fields.status")}</Label>
                <div className="flex items-center gap-3 pt-2">
                  <Switch
                    checked={typeFormData.status === 1}
                    onCheckedChange={(c) =>
                      setTypeFormData((p) => ({ ...p, status: c ? 1 : 0 }))
                    }
                  />
                  <span className="text-sm">{t(statusKey(typeFormData.status))}</span>
                </div>
              </div>
            </div>
            <div>
              <Label className="mb-1.5 block">{t("system.dict.type.fields.remark")}</Label>
              <Input
                value={typeFormData.remark}
                onChange={(e) =>
                  setTypeFormData((p) => ({ ...p, remark: e.target.value }))
                }
                placeholder={t("system.dict.type.placeholder.remark")}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTypeFormOpen(false)}>
              {t("common.actions.cancel")}
            </Button>
            <Button onClick={onSaveType} disabled={isSavingType}>
              {isSavingType ? t("common.saving") : t("common.actions.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 字典类型删除确认弹窗 */}
      <AlertDialog open={typeDeleteOpen} onOpenChange={setTypeDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("common.confirmDeleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("system.dict.type.deleteConfirm", { name: deletingType?.dictName })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.actions.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90"
              onClick={onConfirmDeleteType}
              disabled={isDeletingType}
            >
              {isDeletingType ? t("common.deleting") : t("common.confirmDeleteTitle")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 字典数据新增/编辑弹窗 */}
      <Dialog open={dataFormOpen} onOpenChange={setDataFormOpen}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>
              {editingData
                ? t("system.dict.data.edit")
                : t("system.dict.data.addNew")}
            </DialogTitle>
            <DialogDescription>
              {t("system.dict.data.descWithType", { type: currentDictType?.dictType })}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="mb-1.5 block">
                  {t("system.dict.data.fields.dictLabel")} <span className="text-destructive">*</span>
                </Label>
                <Input
                  value={dataFormData.dictLabel}
                  onChange={(e) =>
                    setDataFormData((p) => ({
                      ...p,
                      dictLabel: e.target.value,
                    }))
                  }
                  placeholder={t("system.dict.data.placeholder.dictLabel")}
                />
              </div>
              <div>
                <Label className="mb-1.5 block">
                  {t("system.dict.data.fields.dictValue")} <span className="text-destructive">*</span>
                </Label>
                <Input
                  value={dataFormData.dictValue}
                  onChange={(e) =>
                    setDataFormData((p) => ({
                      ...p,
                      dictValue: e.target.value,
                    }))
                  }
                  placeholder={t("system.dict.data.placeholder.dictValue")}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="mb-1.5 block">{t("common.sort")}</Label>
                <Input
                  type="number"
                  value={dataFormData.sort}
                  onChange={(e) =>
                    setDataFormData((p) => ({
                      ...p,
                      sort: Number(e.target.value) || 0,
                    }))
                  }
                />
              </div>
              <div>
                <Label className="mb-1.5 block">{t("system.dict.data.fields.status")}</Label>
                <div className="flex items-center gap-3 pt-2">
                  <Switch
                    checked={dataFormData.status === 1}
                    onCheckedChange={(c) =>
                      setDataFormData((p) => ({ ...p, status: c ? 1 : 0 }))
                    }
                  />
                  <span className="text-sm">{t(statusKey(dataFormData.status))}</span>
                </div>
              </div>
            </div>
            <div>
              <Label className="mb-1.5 block">{t("system.dict.data.fields.remark")}</Label>
              <Input
                value={dataFormData.remark}
                onChange={(e) =>
                  setDataFormData((p) => ({ ...p, remark: e.target.value }))
                }
                placeholder={t("system.dict.data.placeholder.remark")}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDataFormOpen(false)}>
              {t("common.actions.cancel")}
            </Button>
            <Button onClick={onSaveData} disabled={isSavingData}>
              {isSavingData ? t("common.saving") : t("common.actions.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 字典数据删除确认弹窗 */}
      <AlertDialog open={dataDeleteOpen} onOpenChange={setDataDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("common.confirmDeleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("system.dict.data.deleteConfirm", { name: deletingData?.dictLabel })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.actions.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90"
              onClick={onConfirmDeleteData}
              disabled={isDeletingData}
            >
              {isDeletingData ? t("common.deleting") : t("common.confirmDeleteTitle")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
