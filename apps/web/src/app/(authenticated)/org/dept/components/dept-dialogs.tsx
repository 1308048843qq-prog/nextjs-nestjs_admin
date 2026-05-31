"use client";

import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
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
import type { SysDept } from "@/types/system";

interface DeptFormData {
  parentId: number | null;
  deptName: string;
  sort: number;
  leader: string;
  phone: string;
  email: string;
  status: number;
}

interface DeptDialogsProps {
  formOpen: boolean;
  setFormOpen: (open: boolean) => void;
  editingDept: SysDept | null;
  formData: DeptFormData;
  setFormData: React.Dispatch<React.SetStateAction<DeptFormData>>;
  allDepts: SysDept[];
  onSubmit: () => void;
  isPending: boolean;

  // Delete Dialog
  deleteDialogOpen: boolean;
  setDeleteDialogOpen: (open: boolean) => void;
  deletingDept: SysDept | null;
  onConfirmDelete: () => void;
  deletePending: boolean;
}

export function DeptDialogs({
  formOpen,
  setFormOpen,
  editingDept,
  formData,
  setFormData,
  allDepts,
  onSubmit,
  isPending,

  deleteDialogOpen,
  setDeleteDialogOpen,
  deletingDept,
  onConfirmDelete,
  deletePending,
}: DeptDialogsProps) {
  const { t } = useTranslation();
  return (
    <>
      {/* 新增/编辑弹窗 */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>
              {editingDept ? t("system.dept.edit") : t("system.dept.add")}
            </DialogTitle>
            <DialogDescription>{t("system.dept.addDesc")}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="mb-1.5 block">{t("system.dept.fields.parent")}</Label>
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
                    <SelectValue placeholder={t("system.dept.topLevel")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="root">{t("system.dept.topLevel")}</SelectItem>
                    {allDepts.map((d: SysDept) => (
                      <SelectItem key={d.id} value={String(d.id)}>
                        {d.deptName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="mb-1.5 block font-semibold">
                  {t("system.dept.fields.deptName")} <span className="text-destructive">*</span>
                </Label>
                <Input
                  value={formData.deptName}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, deptName: e.target.value }))
                  }
                  placeholder={t("system.dept.placeholder.deptName")}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="mb-1.5 block">{t("system.dept.fields.leader")}</Label>
                <Input
                  value={formData.leader}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, leader: e.target.value }))
                  }
                  placeholder={t("system.dept.placeholder.leader")}
                />
              </div>
              <div>
                <Label className="mb-1.5 block">{t("system.dept.fields.phone")}</Label>
                <Input
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, phone: e.target.value }))
                  }
                  placeholder={t("system.dept.placeholder.phone")}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="mb-1.5 block">{t("system.dept.fields.email")}</Label>
                <Input
                  value={formData.email}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, email: e.target.value }))
                  }
                  placeholder={t("system.dept.placeholder.email")}
                />
              </div>
              <div>
                <Label className="mb-1.5 block font-semibold">{t("system.dept.fields.sort")}</Label>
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
            </div>
            <div>
              <Label className="mb-1.5 block">{t("system.dept.fields.status")}</Label>
              <div className="flex items-center gap-3 pt-1">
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
              {t("system.dept.msg.deleteConfirm", { name: deletingDept?.deptName })}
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
  );
}
