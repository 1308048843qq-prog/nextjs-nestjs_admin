"use client";

import { useTranslation } from "react-i18next";
import { type OperLogData } from "../../types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Trash2, Eye } from "lucide-react";
import { operBusinessTypeKey } from "@/lib/i18n-enums";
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

interface OperLogTableProps {
  logs: OperLogData[];
  loading: boolean;
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onViewDetail: (log: OperLogData) => void;
  onDelete: (id: number) => void;
}

export function OperLogTable({
  logs,
  loading,
  total,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  onViewDetail,
  onDelete,
}: OperLogTableProps) {
  const { t } = useTranslation();

  const totalPages = Math.ceil(total / pageSize) || 1;

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12 text-muted-foreground text-sm border rounded-lg">
        {t("common.loading")}
      </div>
    );
  }

  if (logs.length === 0) {
    return (
      <div className="flex justify-center items-center py-12 text-muted-foreground text-sm border rounded-lg">
        {t("common.noData")}
      </div>
    );
  }

  return (
    <TooltipProvider>
    <div className="border rounded-lg shadow-sm bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="text-center">{t("monitor.operLog.fields.title")}</TableHead>
            <TableHead className="text-center">{t("monitor.operLog.fields.businessType")}</TableHead>
            <TableHead className="text-center">{t("monitor.operLog.fields.requestMethod")}</TableHead>
            <TableHead className="text-center">{t("monitor.operLog.fields.operName")}</TableHead>
            <TableHead className="text-center">{t("monitor.operLog.fields.operIp")}</TableHead>
            <TableHead className="text-center">{t("monitor.operLog.fields.status")}</TableHead>
            <TableHead className="text-center">{t("monitor.operLog.fields.operTime")}</TableHead>
            <TableHead className="w-[120px] text-center">{t("common.operation")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {logs.map((log) => (
            <TableRow key={log.id} className="hover:bg-muted/10">
              <TableCell className="font-semibold text-foreground text-center">
                {log.title}
              </TableCell>
              <TableCell className="text-center">
                <Badge variant="secondary">
                  {t(operBusinessTypeKey(log.businessType))}
                </Badge>
              </TableCell>
              <TableCell className="font-mono text-xs max-w-[240px] truncate text-center">
                <Tooltip>
                  <TooltipTrigger className="cursor-default max-w-full truncate inline-block text-center">
                    <span className="text-muted-foreground mr-1">[{log.requestMethod}]</span>
                    {log.operUrl}
                  </TooltipTrigger>
                  <TooltipContent className="max-w-xs break-all">
                    {`[${log.requestMethod}] ${log.operUrl}`}
                  </TooltipContent>
                </Tooltip>
              </TableCell>
              <TableCell className="text-center">{log.operName}</TableCell>
              <TableCell className="font-mono text-xs text-center">{log.operIp}</TableCell>
              <TableCell className="text-center">
                <Badge
                  variant={log.status === 0 ? "default" : "destructive"}
                  className={
                    log.status === 0
                      ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                      : ""
                  }
                >
                  {t(log.status === 0 ? "monitor.operLog.statusOk" : "monitor.operLog.statusFail")}
                </Badge>
              </TableCell>
              <TableCell className="text-center">
                {new Date(log.operTime).toLocaleString()}
              </TableCell>
              <TableCell className="text-center">
                <div className="flex gap-1 justify-center">
                  <ActionTooltipButton
                    variant="ghost"
                    size="sm"
                    onClick={() => onViewDetail(log)}
                    tooltip={t("common.actions.view")}
                  >
                    <Eye className="h-4 w-4" />
                  </ActionTooltipButton>
                  <ActionTooltipButton
                    variant="ghost"
                    size="sm"
                    onClick={() => onDelete(log.id)}
                    tooltip={t("common.actions.delete")}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </ActionTooltipButton>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>

      {/* Pagination */}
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
