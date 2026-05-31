"use client";

import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Pencil, Trash2, Play } from "lucide-react";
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
import { jobStatusKey } from "@/lib/i18n-enums";
import type { JobData } from "../types";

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

interface JobTableProps {
  jobs: JobData[];
  loading: boolean;
  onEdit: (job: JobData) => void;
  onDelete: (job: JobData) => void;
  onRunOnce: (job: JobData) => void;
  onToggleStatus: (job: JobData, checked: boolean) => void;
}

export function JobTable({
  jobs,
  loading,
  onEdit,
  onDelete,
  onRunOnce,
  onToggleStatus,
}: JobTableProps) {
  const { t } = useTranslation();
  const jobsList = Array.isArray(jobs) ? jobs : [];

  return (
    <TooltipProvider>
      <div className="bg-card rounded-lg border shadow-sm">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>{t("monitor.job.fields.jobName")}</TableHead>
            <TableHead>{t("monitor.job.fields.jobGroup")}</TableHead>
            <TableHead>{t("monitor.job.fields.invokeTarget")}</TableHead>
            <TableHead>{t("monitor.job.fields.cronExpression")}</TableHead>
            <TableHead>{t("monitor.job.fields.status")}</TableHead>
            <TableHead>{t("monitor.job.fields.remark")}</TableHead>
            <TableHead className="text-right">{t("common.operation")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {loading ? (
            <TableRow>
              <TableCell
                colSpan={7}
                className="text-muted-foreground h-32 text-center"
              >
                {t("common.loading")}
              </TableCell>
            </TableRow>
          ) : jobsList.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={7}
                className="text-muted-foreground h-32 text-center"
              >
                {t("common.noData")}
              </TableCell>
            </TableRow>
          ) : (
            jobsList.map((job) => (
              <TableRow key={job.id} className="hover:bg-muted/20">
                <TableCell className="text-foreground font-semibold">
                  {job.jobName}
                </TableCell>
                <TableCell>
                  <Badge variant="outline">{job.jobGroup}</Badge>
                </TableCell>
                <TableCell className="font-mono text-xs">
                  {job.invokeTarget}
                </TableCell>
                <TableCell className="text-primary font-mono text-xs">
                  {job.cronExpression}
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-2">
                    <Switch
                      checked={job.status === 1}
                      onCheckedChange={(checked) => onToggleStatus(job, checked)}
                    />
                    <span className="text-muted-foreground text-xs">
                      {t(jobStatusKey(job.status))}
                    </span>
                  </div>
                </TableCell>
                <TableCell className="max-w-[150px] truncate">
                  {job.remark || "-"}
                </TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <ActionTooltipButton
                      variant="ghost"
                      size="sm"
                      tooltip={t("monitor.job.run")}
                      onClick={() => onRunOnce(job)}
                    >
                      <Play className="h-4 w-4 text-green-600" />
                    </ActionTooltipButton>
                    <ActionTooltipButton
                      variant="ghost"
                      size="sm"
                      onClick={() => onEdit(job)}
                      tooltip={t("common.actions.edit")}
                    >
                      <Pencil className="h-4 w-4" />
                    </ActionTooltipButton>
                    <ActionTooltipButton
                      variant="ghost"
                      size="sm"
                      onClick={() => onDelete(job)}
                      tooltip={t("common.actions.delete")}
                    >
                      <Trash2 className="text-destructive h-4 w-4" />
                    </ActionTooltipButton>
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
      </div>
    </TooltipProvider>
  );
}
