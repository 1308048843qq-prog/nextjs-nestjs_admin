"use client";

import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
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
import { storageApi } from "@/lib/api";
import { getUserAvatarFallback, getUserAvatarStyle } from "@/lib/avatar";
import { statusKey } from "@/lib/i18n-enums";
import type { SysUser, SysRole, SysDept, SysPost } from "@/types/system";

interface UserFormData {
  username: string;
  password: string;
  nickname: string;
  email: string;
  phone: string;
  gender: number;
  status: number;
  deptId?: number;
  postIds: number[];
  avatar?: string;
  roleIds: number[];
}

interface UserDialogsProps {
  formOpen: boolean;
  setFormOpen: (open: boolean) => void;
  editingUser: SysUser | null;
  formData: UserFormData;
  setFormData: React.Dispatch<React.SetStateAction<UserFormData>>;
  roles: SysRole[];
  depts: SysDept[];
  posts: SysPost[];
  onSubmit: () => void;
  isPending: boolean;

  // Delete dialog
  deleteDialogOpen: boolean;
  setDeleteDialogOpen: (open: boolean) => void;
  deletingUser: SysUser | null;
  onConfirmDelete: () => void;
  deletePending: boolean;

  // Reset password dialog
  resetPwdOpen: boolean;
  setResetPwdOpen: (open: boolean) => void;
  resetPwdUser: SysUser | null;
  onConfirmResetPwd: () => void;
  resetPwdPending: boolean;
}

// 将部门树扁平化为带缩进的下拉选项
function flattenDeptOptions(
  depts: SysDept[],
  depth = 0,
): { id: number; label: string }[] {
  const out: { id: number; label: string }[] = [];
  for (const d of depts) {
    out.push({ id: d.id, label: `${"　".repeat(depth)}${d.deptName}` });
    if (d.children && d.children.length > 0) {
      out.push(...flattenDeptOptions(d.children, depth + 1));
    }
  }
  return out;
}

export function UserDialogs({
  formOpen,
  setFormOpen,
  editingUser,
  formData,
  setFormData,
  roles,
  depts,
  posts,
  onSubmit,
  isPending,

  deleteDialogOpen,
  setDeleteDialogOpen,
  deletingUser,
  onConfirmDelete,
  deletePending,

  resetPwdOpen,
  setResetPwdOpen,
  resetPwdUser,
  onConfirmResetPwd,
  resetPwdPending,
}: UserDialogsProps) {
  const { t } = useTranslation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const deptOptions = flattenDeptOptions(depts);

  const handleAvatarChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarUploading(true);
    try {
      const { url } = await storageApi.upload(file);
      setFormData((p) => ({ ...p, avatar: url }));
    } finally {
      setAvatarUploading(false);
      e.target.value = "";
    }
  };

  return (
    <>
      {/* 新增/编辑对话框 */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-[520px]">
          <DialogHeader>
            <DialogTitle>
              {editingUser ? t("system.user.edit") : t("system.user.add")}
            </DialogTitle>
            <DialogDescription>
              {editingUser
                ? t("system.user.editDesc")
                : t("system.user.addDesc")}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="mb-1.5 block">
                  {t("system.user.fields.username")}{" "}
                  <span className="text-destructive">*</span>
                </Label>
                <Input
                  value={formData.username}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, username: e.target.value }))
                  }
                  placeholder={t("system.user.placeholder.username")}
                  disabled={!!editingUser}
                />
              </div>
              <div>
                <Label className="mb-1.5 block">
                  {editingUser
                    ? t("system.user.fields.newPassword")
                    : t("system.user.fields.password")}{" "}
                  {!editingUser && <span className="text-destructive">*</span>}
                </Label>
                <Input
                  type="password"
                  value={formData.password}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, password: e.target.value }))
                  }
                  placeholder={
                    editingUser
                      ? t("system.user.placeholder.passwordEdit")
                      : t("system.user.placeholder.password")
                  }
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="mb-1.5 block">
                  {t("system.user.fields.nickname")}
                </Label>
                <Input
                  value={formData.nickname}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, nickname: e.target.value }))
                  }
                  placeholder={t("system.user.placeholder.nickname")}
                />
              </div>
              <div>
                <Label className="mb-1.5 block">
                  {t("system.user.fields.phone")}
                </Label>
                <Input
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, phone: e.target.value }))
                  }
                  placeholder={t("system.user.placeholder.phone")}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="mb-1.5 block">
                  {t("system.user.fields.email")}
                </Label>
                <Input
                  value={formData.email}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, email: e.target.value }))
                  }
                  placeholder={t("system.user.placeholder.email")}
                />
              </div>
              <div>
                <Label className="mb-1.5 block">
                  {t("system.user.fields.gender")}
                </Label>
                <Select
                  value={String(formData.gender)}
                  onValueChange={(v) =>
                    setFormData((p) => ({ ...p, gender: Number(v) }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">{t("common.gender.0")}</SelectItem>
                    <SelectItem value="1">{t("common.gender.1")}</SelectItem>
                    <SelectItem value="2">{t("common.gender.2")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="mb-1.5 block">
                  {t("system.user.fields.dept")}
                </Label>
                <Select
                  value={
                    formData.deptId != null ? String(formData.deptId) : undefined
                  }
                  onValueChange={(v) =>
                    setFormData((p) => ({
                      ...p,
                      deptId: v ? Number(v) : undefined,
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t("common.selectPlaceholder")} />
                  </SelectTrigger>
                  <SelectContent>
                    {deptOptions.map((d) => (
                      <SelectItem key={d.id} value={String(d.id)}>
                        {d.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="mb-1.5 block">
                  {t("system.user.fields.status")}
                </Label>
                <div className="flex items-center gap-3 pt-1">
                  <Switch
                    checked={formData.status === 1}
                    onCheckedChange={(checked) =>
                      setFormData((p) => ({ ...p, status: checked ? 1 : 0 }))
                    }
                  />
                  <span className="text-sm">{t(statusKey(formData.status))}</span>
                </div>
              </div>
            </div>
            <div>
              <Label className="mb-1.5 block">
                {t("system.user.fields.avatar")}
              </Label>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={avatarUploading}
                  className="relative flex h-14 w-14 items-center justify-center overflow-hidden rounded-full border text-sm font-medium disabled:opacity-60"
                  style={
                    !formData.avatar
                      ? getUserAvatarStyle(
                          formData.nickname || formData.username || "?",
                        )
                      : undefined
                  }
                >
                  {formData.avatar ? (
                    <img
                      src={formData.avatar}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span>
                      {getUserAvatarFallback(
                        formData.nickname || formData.username || "?",
                      )}
                    </span>
                  )}
                  {avatarUploading && (
                    <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-white">
                      <Upload className="h-4 w-4 animate-pulse" />
                    </span>
                  )}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleAvatarChange}
                />
              </div>
            </div>
            {posts.length > 0 && (
              <div>
                <Label className="mb-1.5 block">
                  {t("system.user.fields.post")}
                </Label>
                <div className="flex flex-wrap gap-2 rounded-md border p-3">
                  {posts.map((post: SysPost) => (
                    <label
                      key={post.id}
                      className="flex cursor-pointer items-center gap-1.5"
                    >
                      <Checkbox
                        checked={formData.postIds.includes(post.id)}
                        onCheckedChange={(checked) => {
                          setFormData((p) => ({
                            ...p,
                            postIds: checked
                              ? [...p.postIds, post.id]
                              : p.postIds.filter((id) => id !== post.id),
                          }));
                        }}
                      />
                      <span className="text-sm">{post.postName}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
            {roles.length > 0 && (
              <div>
                <Label className="mb-1.5 block">
                  {t("system.user.fields.role")}
                </Label>
                <div className="flex flex-wrap gap-2 rounded-md border p-3">
                  {roles.map((role: SysRole) => (
                    <label
                      key={role.id}
                      className="flex cursor-pointer items-center gap-1.5"
                    >
                      <Checkbox
                        checked={formData.roleIds.includes(role.id)}
                        onCheckedChange={(checked) => {
                          setFormData((p) => ({
                            ...p,
                            roleIds: checked
                              ? [...p.roleIds, role.id]
                              : p.roleIds.filter((id) => id !== role.id),
                          }));
                        }}
                      />
                      <span className="text-sm">{role.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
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
              {t("system.user.msg.deleteConfirm", {
                name: deletingUser?.username,
              })}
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

      {/* 重置密码确认 */}
      <AlertDialog open={resetPwdOpen} onOpenChange={setResetPwdOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("system.user.resetPwd")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("system.user.msg.resetPwdConfirm", {
                name: resetPwdUser?.username,
              })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.actions.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={onConfirmResetPwd}
              disabled={resetPwdPending}
            >
              {resetPwdPending ? t("common.saving") : t("common.actions.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

interface ImportDialogProps {
  open: boolean;
  setOpen: (open: boolean) => void;
  onConfirm: (file: File) => void;
  isPending: boolean;
  onDownloadTemplate: () => void;
}

export function ImportDialog({
  open,
  setOpen,
  onConfirm,
  isPending,
  onDownloadTemplate,
}: ImportDialogProps) {
  const { t } = useTranslation();
  const [file, setFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (selected) {
      setFile(selected);
    }
  };

  const handleUpload = () => {
    if (file) {
      onConfirm(file);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{t("common.actions.import")}</DialogTitle>
          <DialogDescription>
            {t("system.user.import.desc")}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div
            onClick={() => fileInputRef.current?.click()}
            className="flex flex-col items-center justify-center rounded-lg border border-dashed p-6 text-center cursor-pointer hover:bg-muted/50 transition-colors"
          >
            <Upload className="mb-2.5 h-8 w-8 text-muted-foreground" />
            {file ? (
              <span className="text-sm font-medium">{file.name}</span>
            ) : (
              <span className="text-sm text-muted-foreground">{t("system.user.import.selectFile")}</span>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={handleFileChange}
            />
          </div>
          <div className="flex justify-end text-xs">
            <Button
              variant="link"
              onClick={onDownloadTemplate}
              className="h-auto p-0 text-primary"
            >
              {t("system.user.import.downloadTemplate")}
            </Button>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            {t("common.actions.cancel")}
          </Button>
          <Button onClick={handleUpload} disabled={!file || isPending}>
            {isPending ? t("common.loading") : t("common.actions.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

interface BatchDeleteDialogProps {
  open: boolean;
  setOpen: (open: boolean) => void;
  selectedCount: number;
  onConfirm: () => void;
  isPending: boolean;
}

export function BatchDeleteDialog({
  open,
  setOpen,
  selectedCount,
  onConfirm,
  isPending,
}: BatchDeleteDialogProps) {
  const { t } = useTranslation();
  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t("common.confirmDeleteTitle")}</AlertDialogTitle>
          <AlertDialogDescription>
            {t("system.user.confirm.batchDelete", {
              count: selectedCount,
            })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>{t("common.actions.cancel")}</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive hover:bg-destructive/90"
            onClick={onConfirm}
            disabled={isPending}
          >
            {isPending ? t("common.deleting") : t("common.confirmDeleteTitle")}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

