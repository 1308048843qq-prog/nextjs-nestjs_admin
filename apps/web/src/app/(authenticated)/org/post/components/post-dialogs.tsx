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
import type { SysPost } from "@/types/system"

interface PostFormData {
  postCode: string
  postName: string
  sort: number
  status: number
  remark: string
}

interface PostDialogsProps {
  formOpen: boolean
  setFormOpen: (open: boolean) => void
  editingPost: SysPost | null
  formData: PostFormData
  setFormData: React.Dispatch<React.SetStateAction<PostFormData>>
  onSubmit: () => void
  isPending: boolean

  // Delete Dialog
  deleteDialogOpen: boolean
  setDeleteDialogOpen: (open: boolean) => void
  deletingPost: SysPost | null
  onConfirmDelete: () => void
  deletePending: boolean
}

export function PostDialogs({
  formOpen,
  setFormOpen,
  editingPost,
  formData,
  setFormData,
  onSubmit,
  isPending,

  deleteDialogOpen,
  setDeleteDialogOpen,
  deletingPost,
  onConfirmDelete,
  deletePending,
}: PostDialogsProps) {
  const { t } = useTranslation()
  return (
    <>
      {/* 新增/编辑弹窗 */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>
              {editingPost ? t("system.post.edit") : t("system.post.add")}
            </DialogTitle>
            <DialogDescription>{t("system.post.addDesc")}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="mb-1.5 block">
                  {t("system.post.fields.postCode")} <span className="text-destructive">*</span>
                </Label>
                <Input
                  value={formData.postCode}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, postCode: e.target.value }))
                  }
                  placeholder={t("system.post.placeholder.postCode")}
                  disabled={!!editingPost}
                />
              </div>
              <div>
                <Label className="mb-1.5 block">
                  {t("system.post.fields.postName")} <span className="text-destructive">*</span>
                </Label>
                <Input
                  value={formData.postName}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, postName: e.target.value }))
                  }
                  placeholder={t("system.post.placeholder.postName")}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="mb-1.5 block">{t("common.sort")}</Label>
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
                <Label className="mb-1.5 block">{t("system.post.fields.status")}</Label>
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
              <Label className="mb-1.5 block">{t("system.post.fields.remark")}</Label>
              <Input
                value={formData.remark}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, remark: e.target.value }))
                }
                placeholder={t("system.post.placeholder.remark")}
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
              {t("system.post.msg.deleteConfirm", { name: deletingPost?.postName })}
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

interface MovePostDialogProps {
  open: boolean;
  setOpen: (open: boolean) => void;
  post: SysPost | null;
  posts: SysPost[];
  onConfirm: (parentId: number | null) => void;
  isPending: boolean;
}

import { useState, useEffect } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export function MovePostDialog({
  open,
  setOpen,
  post,
  posts,
  onConfirm,
  isPending,
}: MovePostDialogProps) {
  const { t } = useTranslation();
  const [parentId, setParentId] = useState<string>("0");

  useEffect(() => {
    if (post) {
      setParentId(post.parentId ? String(post.parentId) : "0");
    }
  }, [post]);

  const eligiblePosts = posts.filter((p) => p.id !== post?.id);

  const handleConfirm = () => {
    onConfirm(parentId === "0" ? null : Number(parentId));
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-[420px]">
        <DialogHeader>
          <DialogTitle>{t("system.post.moveLevel")}</DialogTitle>
          <DialogDescription>
            {t("system.post.movePrompt", {
              name: post?.postName,
            })}
          </DialogDescription>
        </DialogHeader>
        <div className="py-4">
          <Label className="mb-1.5 block">{t("system.post.parentPost")}</Label>
          <Select value={parentId} onValueChange={(val) => setParentId(val ?? "0")}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="0">{t("system.post.noParent")}</SelectItem>
              {eligiblePosts.map((p) => (
                <SelectItem key={p.id} value={String(p.id)}>
                  {p.postName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            {t("common.actions.cancel")}
          </Button>
          <Button onClick={handleConfirm} disabled={isPending}>
            {isPending ? t("common.saving") : t("common.actions.confirm")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

