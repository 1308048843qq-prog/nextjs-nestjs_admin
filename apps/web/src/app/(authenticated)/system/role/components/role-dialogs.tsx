"use client"

import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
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
import type { SysRole, SysMenu } from "@/types/system"

interface RoleFormData {
  name: string
  code: string
  status: number
  remark: string
  menuIds: number[]
}

interface RoleDialogsProps {
  formOpen: boolean
  setFormOpen: (open: boolean) => void
  editingRole: SysRole | null
  formData: RoleFormData
  setFormData: React.Dispatch<React.SetStateAction<RoleFormData>>
  onSubmit: () => void
  isPending: boolean

  // Delete Dialog
  deleteDialogOpen: boolean
  setDeleteDialogOpen: (open: boolean) => void
  deletingRole: SysRole | null
  onConfirmDelete: () => void
  deletePending: boolean

  // Menu Assign Dialog
  menuDialogOpen: boolean
  setMenuDialogOpen: (open: boolean) => void
  menuTargetRole: SysRole | null
  menuTree: SysMenu[]
  menuSelectedIds: number[]
  onToggleMenuId: (id: number) => void
  onConfirmAssignMenus: () => void
  assignMenusPending: boolean
}

// 递归渲染菜单树选择
function MenuTreeSelect({
  menus,
  selectedIds,
  onToggle,
  buttonLabel,
  level = 0,
}: {
  menus: SysMenu[]
  selectedIds: number[]
  onToggle: (id: number) => void
  buttonLabel: string
  level?: number
}) {
  const { t } = useTranslation()
  return (
    <div className={level > 0 ? "ml-5" : ""}>
      {menus.map((menu) => (
        <div key={menu.id}>
          <label className="flex cursor-pointer items-center gap-1.5 py-0.5">
            <Checkbox
              checked={selectedIds.includes(menu.id)}
              onCheckedChange={() => onToggle(menu.id)}
            />
            <span className="text-sm">
              {t(menu.title)}
              {menu.type === 3 && (
                <Badge variant="outline" className="ml-1 text-[10px]">
                  {buttonLabel}
                </Badge>
              )}
            </span>
          </label>
          {menu.children && menu.children.length > 0 && (
            <MenuTreeSelect
              menus={menu.children}
              selectedIds={selectedIds}
              onToggle={onToggle}
              buttonLabel={buttonLabel}
              level={level + 1}
            />
          )}
        </div>
      ))}
    </div>
  )
}

export function RoleDialogs({
  formOpen,
  setFormOpen,
  editingRole,
  formData,
  setFormData,
  onSubmit,
  isPending,

  deleteDialogOpen,
  setDeleteDialogOpen,
  deletingRole,
  onConfirmDelete,
  deletePending,

  menuDialogOpen,
  setMenuDialogOpen,
  menuTargetRole,
  menuTree,
  menuSelectedIds,
  onToggleMenuId,
  onConfirmAssignMenus,
  assignMenusPending,
}: RoleDialogsProps) {
  const { t } = useTranslation()

  return (
    <>
      {/* 新增/编辑角色 */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>
              {editingRole ? t("system.role.edit") : t("system.role.add")}
            </DialogTitle>
            <DialogDescription>
              {editingRole ? t("system.role.editDesc") : t("system.role.addDesc")}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="mb-1.5 block">
                  {t("system.role.fields.name")}{" "}
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  value={formData.name}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, name: e.target.value }))
                  }
                  placeholder={t("system.role.placeholder.name")}
                />
              </div>
              <div>
                <Label className="mb-1.5 block">
                  {t("system.role.fields.code")}{" "}
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  value={formData.code}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, code: e.target.value }))
                  }
                  placeholder={t("system.role.placeholder.code")}
                  disabled={!!editingRole}
                />
              </div>
            </div>
            <div>
              <Label className="mb-1.5 block">{t("system.role.fields.status")}</Label>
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
            <div>
              <Label className="mb-1.5 block">{t("system.role.fields.remark")}</Label>
              <Input
                value={formData.remark}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, remark: e.target.value }))
                }
                placeholder={t("system.role.placeholder.remark")}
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
              {t("system.role.msg.deleteConfirm", { name: deletingRole?.name })}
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

      {/* 菜单权限分配 */}
      <Dialog open={menuDialogOpen} onOpenChange={setMenuDialogOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>
              {t("system.role.assignMenuTitle", { name: menuTargetRole?.name })}
            </DialogTitle>
            <DialogDescription>{t("system.role.assignMenuDesc")}</DialogDescription>
          </DialogHeader>
          <div className="max-h-[400px] overflow-auto rounded-md border p-3">
            {menuTree.length > 0 ? (
              <MenuTreeSelect
                menus={menuTree}
                selectedIds={menuSelectedIds}
                onToggle={onToggleMenuId}
                buttonLabel={t("system.menu.type.3")}
              />
            ) : (
              <p className="text-muted-foreground py-8 text-center text-sm">
                {t("system.role.noMenuData")}
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMenuDialogOpen(false)}>
              {t("common.actions.cancel")}
            </Button>
            <Button onClick={onConfirmAssignMenus} disabled={assignMenusPending}>
              {assignMenusPending ? t("common.saving") : t("common.actions.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
