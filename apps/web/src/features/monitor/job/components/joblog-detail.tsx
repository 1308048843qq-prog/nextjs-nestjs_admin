"use client";

import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import type { JobLogData } from "../types";

interface JobLogDetailProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  log: JobLogData | null;
}

export function JobLogDetail({ open, onOpenChange, log }: JobLogDetailProps) {
  const { t } = useTranslation();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[85vh] flex-col overflow-hidden sm:max-w-[620px]">
        <DialogHeader className="shrink-0">
          <DialogTitle>{t("monitor.job.log.detailTitle")}</DialogTitle>
        </DialogHeader>

        {log && (
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto py-2 text-sm">
            <div className="grid grid-cols-2 gap-x-6 gap-y-4 rounded-lg border p-4">
              <div className="space-y-1">
                <span className="text-muted-foreground block text-xs font-semibold">
                  {t("monitor.job.log.fields.jobName")}
                </span>
                <p className="break-all">{log.jobName || "-"}</p>
              </div>
              <div className="space-y-1">
                <span className="text-muted-foreground block text-xs font-semibold">
                  {t("monitor.job.log.fields.invokeTarget")}
                </span>
                <p className="font-mono break-all">{log.invokeTarget || "-"}</p>
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-destructive block text-xs font-semibold">
                {t("monitor.job.log.stackInfo")}
              </span>
              <pre className="text-destructive bg-destructive/5 border-destructive/20 max-h-[400px] overflow-auto rounded border p-4 font-mono text-xs break-all whitespace-pre-wrap">
                {log.exceptionInfo || t("monitor.job.log.noException")}
              </pre>
            </div>
          </div>
        )}

        <DialogFooter className="shrink-0">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t("common.actions.close")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
