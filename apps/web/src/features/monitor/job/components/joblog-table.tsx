"use client";

import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Trash2, FileText } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from "@/components/ui/tooltip";
import type { JobLogData } from "../types";
import { TablePagination } from "@/components/table-pagination";

interface ActionTooltipButtonProps extends React.ComponentPropsWithoutRef<typeof Button> {
  tooltip: string;
  children: React.ReactNode;
}

function ActionTooltipButton({ tooltip, children, ...props }: ActionTooltipButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger render={(triggerProps) => <span {...triggerProps} />}>
        <Button {...props}>
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        {tooltip}
      </TooltipContent>
    </Tooltip>
  );
}

interface JobLogTableProps {
  logs: JobLogData[];
  loading: boolean;
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onViewDetail: (log: JobLogData) => void;
  onDelete: (log: JobLogData) => void;
}

export function JobLogTable({
  logs,
  loading,
  total,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  onViewDetail,
  onDelete,
}: JobLogTableProps) {
  const { t } = useTranslation();

  const totalPages = Math.ceil(total / pageSize) || 1;

  if (loading) {
    return (
      <div className="text-muted-foreground flex items-center justify-center rounded-lg border py-12 text-sm">
        {t("common.loading")}
      </div>
    );
  }

  if (logs.length === 0) {
    return (
      <div className="text-muted-foreground flex items-center justify-center rounded-lg border py-12 text-sm">
        {t("common.noData")}
      </div>
    );
  }

  return (
    <TooltipProvider>
      <div className="bg-card rounded-lg border shadow-sm">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("monitor.job.log.fields.jobName")}</TableHead>
            <TableHead>{t("monitor.job.log.fields.invokeTarget")}</TableHead>
            <TableHead>{t("monitor.job.log.fields.jobMessage")}</TableHead>
            <TableHead>{t("monitor.job.log.fields.status")}</TableHead>
            <TableHead>{t("monitor.job.log.fields.startTime")}</TableHead>
            <TableHead>{t("monitor.job.log.fields.cost")}</TableHead>
            <TableHead className="text-right">{t("common.operation")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {logs.map((log) => {
            const start = new Date(log.startTime).getTime();
            const stop = new Date(log.stopTime).getTime();
            const cost = Number.isFinite(start) && Number.isFinite(stop)
              ? Math.max(0, stop - start)
              : 0;
            return (
              <TableRow key={log.id} className="hover:bg-muted/20">
                <TableCell className="text-foreground font-semibold">
                  {log.jobName}
                </TableCell>
                <TableCell className="font-mono text-xs">
                  {log.invokeTarget}
                </TableCell>
                <TableCell className="max-w-[200px] truncate">
                  {log.jobMessage ? (
                    <Tooltip>
                      <TooltipTrigger className="cursor-default text-left max-w-full truncate block">
                        {log.jobMessage}
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs break-all">
                        {log.jobMessage}
                      </TooltipContent>
                    </Tooltip>
                  ) : (
                    "-"
                  )}
                </TableCell>
                <TableCell>
                  <Badge variant={log.status === 0 ? "default" : "destructive"}>
                    {log.status === 0
                      ? t("monitor.job.log.statusNormal")
                      : t("monitor.job.log.statusError")}
                  </Badge>
                </TableCell>
                <TableCell>{new Date(log.startTime).toLocaleString()}</TableCell>
                <TableCell>{cost}ms</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <ActionTooltipButton
                      variant="ghost"
                      size="sm"
                      tooltip={t("monitor.job.log.detailTitle")}
                      onClick={() => onViewDetail(log)}
                      disabled={log.status === 0}
                    >
                      <FileText className="h-4 w-4" />
                    </ActionTooltipButton>
                    <ActionTooltipButton
                      variant="ghost"
                      size="sm"
                      onClick={() => onDelete(log)}
                      tooltip={t("common.actions.delete")}
                    >
                      <Trash2 className="text-destructive h-4 w-4" />
                    </ActionTooltipButton>
                  </div>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>

      <TablePagination
        page={page}
        pageSize={pageSize}
        total={total}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
      </div>
    </TooltipProvider>
  );
}
