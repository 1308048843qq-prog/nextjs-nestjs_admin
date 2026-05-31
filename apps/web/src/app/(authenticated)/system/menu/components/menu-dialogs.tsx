"use client";

import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { IconPicker } from "@/components/ui/icon-picker";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { statusKey } from "@/lib/i18n-enums";
import type { SysMenu } from "@/types/system";

interface MenuFormData {
  parentId: number | null;
  name: string;
  title: string;
  type: number;
  path: string;
  component: string;
  permission: string;
  icon: string;
  sort: number;
  visible: number;
  status: number;
  isFrame: number;
}

interface MenuDialogsProps {
  formOpen: boolean;
  setFormOpen: (open: boolean) => void;
  editingMenu: SysMenu | null;
  formData: MenuFormData;
  setFormData: React.Dispatch<React.SetStateAction<MenuFormData>>;
  parentOptions: SysMenu[];
  onSubmit: () => void;
  isPending: boolean;

  // Delete Dialog
  deleteDialogOpen: boolean;
  setDeleteDialogOpen: (open: boolean) => void;
  deletingMenu: SysMenu | null;
  onConfirmDelete: () => void;
  deletePending: boolean;
}

export function MenuDialogs({
  formOpen,
  setFormOpen,
  editingMenu,
  formData,
  setFormData,
  parentOptions,
  onSubmit,
  isPending,

  deleteDialogOpen,
  setDeleteDialogOpen,
  deletingMenu,
  onConfirmDelete,
  deletePending,
}: MenuDialogsProps) {
  const { t } = useTranslation();
  return (
    <>
      {/* 新增/编辑弹窗 */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-[560px]">
          <DialogHeader>
            <DialogTitle>
              {editingMenu ? t("system.menu.edit") : t("system.menu.add")}
            </DialogTitle>
            <DialogDescription>{t("system.menu.addDesc")}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="mb-1.5 block">{t("system.menu.fields.parent")}</Label>
                <Select
                  value={
                    formData.parentId != null
                      ? String(formData.parentId)
                      : "root"
                  }
                  onValueChange={(v) =>
                    setFormData((p) => ({
                      ...p,
                      parentId: v === "root" ? null : Number(v),
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t("system.menu.topLevel")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="root">{t("system.menu.topLevel")}</SelectItem>
                    {parentOptions.map((m: SysMenu) => (
                      <SelectItem key={m.id} value={String(m.id)}>
                        {t(m.title)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="mb-1.5 block">
                  {t("system.menu.fields.type")} <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={String(formData.type)}
                  onValueChange={(v) =>
                    setFormData((p) => ({ ...p, type: Number(v) }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">{t("system.menu.type.1")}</SelectItem>
                    <SelectItem value="2">{t("system.menu.type.2")}</SelectItem>
                    <SelectItem value="3">{t("system.menu.type.3")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="mb-1.5 block">
                  {t("system.menu.fields.title")} <span className="text-destructive">*</span>
                </Label>
                <Input
                  value={formData.title}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, title: e.target.value }))
                  }
                  placeholder={t("system.menu.placeholder.title")}
                />
              </div>
              <div>
                <Label className="mb-1.5 block">
                  {t("system.menu.fields.name")} <span className="text-destructive">*</span>
                </Label>
                <Input
                  value={formData.name}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, name: e.target.value }))
                  }
                  placeholder={t("system.menu.placeholder.name")}
                />
              </div>
            </div>
            {formData.type !== 3 && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="mb-1.5 block">{t("system.menu.fields.path")}</Label>
                  <Input
                    value={formData.path}
                    onChange={(e) =>
                      setFormData((p) => ({ ...p, path: e.target.value }))
                    }
                    placeholder={t("system.menu.placeholder.path")}
                  />
                </div>
                <div>
                  <Label className="mb-1.5 block">{t("system.menu.fields.icon")}</Label>
                  <IconPicker
                    value={formData.icon}
                    onChange={(val) =>
                      setFormData((p) => ({ ...p, icon: val }))
                    }
                  />
                </div>
              </div>
            )}
            {formData.type !== 3 && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="mb-1.5 block">{t("system.menu.fields.isFrame")}</Label>
                  <div className="flex items-center gap-2 pt-2">
                    <Switch
                      checked={formData.isFrame === 1}
                      onCheckedChange={(c) =>
                        setFormData((p) => ({ ...p, isFrame: c ? 1 : 0 }))
                      }
                    />
                    <span className="text-xs">
                      {formData.isFrame === 1
                        ? t("system.menu.isFrameYes")
                        : t("system.menu.isFrameNo")}
                    </span>
                  </div>
                </div>
              </div>
            )}
            {formData.type === 2 && (
              <div>
                <Label className="mb-1.5 block">{t("system.menu.fields.component")}</Label>
                <Input
                  value={formData.component}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, component: e.target.value }))
                  }
                  placeholder={t("system.menu.placeholder.component")}
                />
              </div>
            )}
            {formData.type === 3 && (
              <div>
                <Label className="mb-1.5 block">{t("system.menu.fields.permission")}</Label>
                <Input
                  value={formData.permission}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, permission: e.target.value }))
                  }
                  placeholder={t("system.menu.placeholder.permission")}
                />
              </div>
            )}
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label className="mb-1.5 block">{t("system.menu.fields.sort")}</Label>
                <Input
                  type="number"
                  value={formData.sort}
                  onChange={(e) =>
                    setFormData((p) => ({
                      ...p,
                      sort: Number(e.target.value) || 0,
                    }))
                  }
                />
              </div>
              <div>
                <Label className="mb-1.5 block">{t("system.menu.fields.status")}</Label>
                <div className="flex items-center gap-2 pt-2">
                  <Switch
                    checked={formData.status === 1}
                    onCheckedChange={(c) =>
                      setFormData((p) => ({ ...p, status: c ? 1 : 0 }))
                    }
                  />
                  <span className="text-xs">{t(statusKey(formData.status))}</span>
                </div>
              </div>
              <div>
                <Label className="mb-1.5 block">{t("system.menu.fields.visible")}</Label>
                <div className="flex items-center gap-2 pt-2">
                  <Switch
                    checked={formData.visible === 1}
                    onCheckedChange={(c) =>
                      setFormData((p) => ({ ...p, visible: c ? 1 : 0 }))
                    }
                  />
                  <span className="text-xs">
                    {formData.visible === 1
                      ? t("system.menu.visibleShow")
                      : t("system.menu.visibleHide")}
                  </span>
                </div>
              </div>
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
              {t("system.menu.msg.deleteConfirm", { name: deletingMenu ? t(deletingMenu.title) : "" })}{" "}
              {deletingMenu?.children?.length
                ? t("system.menu.msg.hasChildren")
                : t("common.cannotUndo")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.actions.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90"
              onClick={onConfirmDelete}
              disabled={deletePending || !!deletingMenu?.children?.length}
            >
              {deletePending ? t("common.deleting") : t("common.confirmDeleteTitle")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
