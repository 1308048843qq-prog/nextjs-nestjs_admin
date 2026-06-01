"use client";

import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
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
import type { JobData, JobFormData } from "../types";
import { CronHelper } from "./cron-helper";

interface JobDialogsProps {
  formOpen: boolean;
  setFormOpen: (open: boolean) => void;
  formData: JobFormData;
  setFormData: React.Dispatch<React.SetStateAction<JobFormData>>;
  onSubmit: () => void;
  isPending: boolean;

  deleteOpen: boolean;
  setDeleteOpen: (open: boolean) => void;
  deletingJob: JobData | null;
  onConfirmDelete: () => void;
  deletePending: boolean;
}

const selectClass =
  "border-input col-span-3 flex h-9 w-full rounded-md border bg-transparent px-3 py-1 text-sm shadow-sm";

export function JobDialogs({
  formOpen,
  setFormOpen,
  formData,
  setFormData,
  onSubmit,
  isPending,
  deleteOpen,
  setDeleteOpen,
  deletingJob,
  onConfirmDelete,
  deletePending,
}: JobDialogsProps) {
  const { t } = useTranslation();

  return (
    <>
      {/* 新增/编辑弹窗 */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-[480px]">
          <DialogHeader>
            <DialogTitle>
              {formData.id
                ? t("monitor.job.editJob")
                : t("monitor.job.addJobTitle")}
            </DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4 text-sm">
            <div className="grid grid-cols-4 items-center gap-4">
              <span className="text-right font-medium">
                {t("monitor.job.fields.jobName")}:
              </span>
              <Input
                value={formData.jobName}
                placeholder={t("monitor.job.placeholder.jobName")}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, jobName: e.target.value }))
                }
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <span className="text-right font-medium">
                {t("monitor.job.fields.jobGroup")}:
              </span>
              <Input
                value={formData.jobGroup}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, jobGroup: e.target.value }))
                }
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <span className="text-right font-medium">
                {t("monitor.job.fields.invokeTarget")}:
              </span>
              <div className="col-span-3 space-y-1">
                <Input
                  value={formData.invokeTarget}
                  placeholder={t("monitor.job.placeholder.invokeTarget")}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, invokeTarget: e.target.value }))
                  }
                />
                <span className="text-muted-foreground block text-[10px] leading-tight">
                  {t("monitor.job.placeholder.invokeTargetHint")}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <span className="text-right font-medium">
                {t("monitor.job.fields.cronExpression")}:
              </span>
              <div className="col-span-3 space-y-1">
                <div className="flex gap-2">
                  <Input
                    value={formData.cronExpression}
                    placeholder={t("monitor.job.placeholder.cronExpression")}
                    onChange={(e) =>
                      setFormData((p) => ({
                        ...p,
                        cronExpression: e.target.value,
                      }))
                    }
                    className="flex-1"
                  />
                  <CronHelper
                    onSelect={(cron) =>
                      setFormData((p) => ({
                        ...p,
                        cronExpression: cron,
                      }))
                    }
                    currentValue={formData.cronExpression}
                  />
                </div>
                <span className="text-muted-foreground block text-[10px] leading-tight">
                  {t("monitor.job.placeholder.cronHint")}
                </span>
              </div>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <span className="text-right font-medium">
                {t("monitor.job.fields.concurrent")}:
              </span>
              <div className="col-span-3">
                <Select
                  value={String(formData.concurrent)}
                  onValueChange={(val) =>
                    setFormData((p) => ({
                      ...p,
                      concurrent: parseInt(val ?? "1", 10),
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">{t("monitor.job.concurrent.0")}</SelectItem>
                    <SelectItem value="1">{t("monitor.job.concurrent.1")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <span className="text-right font-medium">
                {t("monitor.job.fields.status")}:
              </span>
              <div className="col-span-3">
                <Select
                  value={String(formData.status)}
                  onValueChange={(val) =>
                    setFormData((p) => ({
                      ...p,
                      status: parseInt(val ?? "0", 10),
                    }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">{t("monitor.job.status.0")}</SelectItem>
                    <SelectItem value="1">{t("monitor.job.status.1")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <span className="text-right font-medium">
                {t("monitor.job.fields.remark")}:
              </span>
              <Input
                value={formData.remark}
                placeholder={t("common.optional")}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, remark: e.target.value }))
                }
                className="col-span-3"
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
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("common.confirmDeleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("monitor.job.msg.deleteConfirm")}
              {deletingJob ? `「${deletingJob.jobName}」` : ""}
              {t("common.cannotUndo")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.actions.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90"
              onClick={onConfirmDelete}
              disabled={deletePending}
            >
              {deletePending ? t("common.deleting") : t("common.actions.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
