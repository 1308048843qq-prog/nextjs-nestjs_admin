"use client";

import { useTranslation } from "react-i18next";
import { type LoginLogData } from "../../types";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Trash2 } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TablePagination } from "@/components/table-pagination";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from "@/components/ui/tooltip";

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

interface LoginLogTableProps {
  logs: LoginLogData[];
  loading: boolean;
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
  onDelete: (id: number) => void;
}

export function LoginLogTable({
  logs,
  loading,
  total,
  page,
  pageSize,
  onPageChange,
  onPageSizeChange,
  onDelete,
}: LoginLogTableProps) {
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
              <TableHead className="text-center">{t("monitor.loginLog.fields.username")}</TableHead>
              <TableHead className="text-center">{t("monitor.loginLog.fields.ipaddr")}</TableHead>
              <TableHead className="text-center">{t("monitor.loginLog.fields.location")}</TableHead>
              <TableHead className="text-center">{t("monitor.loginLog.fields.browser")}</TableHead>
              <TableHead className="text-center">{t("monitor.loginLog.fields.os")}</TableHead>
              <TableHead className="text-center">{t("monitor.loginLog.fields.status")}</TableHead>
              <TableHead className="text-center">{t("monitor.loginLog.fields.msg")}</TableHead>
              <TableHead className="text-center">{t("monitor.loginLog.fields.loginTime")}</TableHead>
              <TableHead className="w-[80px] text-center">{t("common.operation")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {logs.map((log) => (
              <TableRow key={log.id} className="hover:bg-muted/10">
                <TableCell className="font-semibold text-foreground text-center">
                  {log.username}
                </TableCell>
                <TableCell className="font-mono text-xs text-center">{log.ipaddr}</TableCell>
                <TableCell className="text-center">{log.loginLocation || "-"}</TableCell>
                <TableCell className="text-center">{log.browser || "-"}</TableCell>
                <TableCell className="text-center">{log.os || "-"}</TableCell>
                <TableCell className="text-center">
                  <Badge
                    variant={log.status === 0 ? "default" : "destructive"}
                    className={
                      log.status === 0
                        ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                        : ""
                    }
                  >
                    {t(log.status === 0 ? "monitor.loginLog.statusOk" : "monitor.loginLog.statusFail")}
                  </Badge>
                </TableCell>
                <TableCell className="max-w-[200px] truncate text-center">
                  {log.msg ? (
                    <Tooltip>
                      <TooltipTrigger className="cursor-default text-left max-w-full truncate inline-block text-center">
                        {log.msg}
                      </TooltipTrigger>
                      <TooltipContent className="max-w-xs break-all">
                        {log.msg}
                      </TooltipContent>
                    </Tooltip>
                  ) : (
                    "-"
                  )}
                </TableCell>
                <TableCell className="text-center">
                  {new Date(log.loginTime).toLocaleString()}
                </TableCell>
                <TableCell className="text-center">
                  <ActionTooltipButton
                    variant="ghost"
                    size="sm"
                    onClick={() => onDelete(log.id)}
                    tooltip={t("common.actions.delete")}
                  >
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </ActionTooltipButton>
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
