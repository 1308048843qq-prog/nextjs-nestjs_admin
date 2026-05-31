"use client";

import { useTranslation } from "react-i18next";
import { type OperLogData } from "../../types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { operBusinessTypeKey } from "@/lib/i18n-enums";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";

interface OperLogDetailProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  log: OperLogData | null;
}

export function OperLogDetail({ open, onOpenChange, log }: OperLogDetailProps) {
  const { t } = useTranslation();

  const formatJson = (jsonStr: string | null) => {
    if (!jsonStr) return "-";
    try {
      const obj = JSON.parse(jsonStr);
      return JSON.stringify(obj, null, 2);
    } catch {
      return jsonStr;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[85vh] flex-col overflow-hidden sm:max-w-[620px]">
        <DialogHeader className="shrink-0">
          <DialogTitle>{t("monitor.operLog.detailTitle")}</DialogTitle>
        </DialogHeader>

        {log && (
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto py-2 text-sm">
            {/* 基本信息 */}
            <div className="grid grid-cols-2 gap-x-6 gap-y-4 rounded-lg border p-4">
              <div className="space-y-1">
                <span className="text-muted-foreground block text-xs font-semibold">
                  {t("monitor.operLog.fields.title")}
                </span>
                <p className="break-all">{log.title || "-"}</p>
              </div>
              <div className="space-y-1">
                <span className="text-muted-foreground block text-xs font-semibold">
                  {t("monitor.operLog.fields.businessType")}
                </span>
                <Badge variant="secondary">
                  {t(operBusinessTypeKey(log.businessType))}
                </Badge>
              </div>
              <div className="space-y-1">
                <span className="text-muted-foreground block text-xs font-semibold">
                  {t("monitor.operLog.fields.operName")}
                </span>
                <p className="break-all">{log.operName || "-"}</p>
              </div>
              <div className="space-y-1">
                <span className="text-muted-foreground block text-xs font-semibold">
                  {t("monitor.operLog.fields.status")}
                </span>
                <Badge
                  variant={log.status === 0 ? "default" : "destructive"}
                  className={
                    log.status === 0
                      ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-600"
                      : ""
                  }
                >
                  {t(log.status === 0 ? "monitor.operLog.statusOk" : "monitor.operLog.statusFail")}
                </Badge>
              </div>
              <div className="space-y-1">
                <span className="text-muted-foreground block text-xs font-semibold">
                  {t("monitor.operLog.fields.requestMethod")}
                </span>
                <span className="bg-muted rounded px-1.5 py-0.5 font-mono text-xs">
                  {log.requestMethod || "-"}
                </span>
              </div>
              <div className="space-y-1">
                <span className="text-muted-foreground block text-xs font-semibold">
                  {t("monitor.operLog.fields.operIp")}
                </span>
                <p className="font-mono">{log.operIp || "-"}</p>
              </div>
              <div className="col-span-2 space-y-1">
                <span className="text-muted-foreground block text-xs font-semibold">
                  {t("monitor.operLog.fields.operTime")}
                </span>
                <p>
                  {log.operTime ? new Date(log.operTime).toLocaleString() : "-"}
                </p>
              </div>
            </div>

            {/* 接口地址 */}
            <div className="space-y-1">
              <span className="text-muted-foreground block text-xs font-semibold">
                {t("monitor.operLog.fields.operUrl")}
              </span>
              <div className="bg-muted/30 rounded p-2 font-mono text-xs break-all">
                {log.operUrl || "-"}
              </div>
            </div>

            {/* 类方法签名 */}
            <div className="space-y-1">
              <span className="text-muted-foreground block text-xs font-semibold">
                {t("monitor.operLog.fields.method")}
              </span>
              <div className="bg-muted/30 rounded p-2 font-mono text-xs break-all">
                {log.method || "-"}
              </div>
            </div>

            {/* 请求参数 */}
            <div className="space-y-1">
              <span className="text-muted-foreground block text-xs font-semibold">
                {t("monitor.operLog.fields.operParam")}
              </span>
              <pre className="bg-muted/50 rounded p-4 font-mono text-xs break-all whitespace-pre-wrap">
                {formatJson(log.operParam)}
              </pre>
            </div>

            {/* 返回结果 */}
            <div className="space-y-1">
              <span className="text-muted-foreground block text-xs font-semibold">
                {t("monitor.operLog.fields.jsonResult")}
              </span>
              <pre className="bg-muted/50 rounded p-4 font-mono text-xs break-all whitespace-pre-wrap">
                {formatJson(log.jsonResult)}
              </pre>
            </div>

            {/* 错误消息 */}
            {log.errorMsg && (
              <div className="border-destructive/20 bg-destructive/5 space-y-1 rounded border p-4">
                <span className="text-destructive block text-xs font-semibold">
                  {t("monitor.operLog.fields.errorMsg")}
                </span>
                <pre className="text-destructive font-mono text-xs break-all whitespace-pre-wrap">
                  {log.errorMsg}
                </pre>
              </div>
            )}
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
