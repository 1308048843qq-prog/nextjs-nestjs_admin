"use client";

import { useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Trash } from "lucide-react";
import { Button } from "@/components/ui/button";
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
import { sysOperLogApi } from "@/lib/api";
import { useCurrentPageMeta } from "@/hooks/use-current-page-meta";
import { SectionPageLayout } from "@/components/layout/components/section-page-layout";
import type { OperLogData, PaginatedResult } from "@/features/log/types";
import { OperLogSearch } from "@/features/log/operlog/components/operlog-search";
import { OperLogTable } from "@/features/log/operlog/components/operlog-table";
import { OperLogDetail } from "@/features/log/operlog/components/operlog-detail";

export default function OperLogPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { icon: PageIcon, title: pageTitle } = useCurrentPageMeta();

  const [title, setTitle] = useState("");
  const [operName, setOperName] = useState("");
  const [status, setStatus] = useState("all");
  const [query, setQuery] = useState({ title: "", operName: "", status: "all" });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedLog, setSelectedLog] = useState<OperLogData | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [cleanOpen, setCleanOpen] = useState(false);

  const { data: result, isLoading } = useQuery<PaginatedResult<OperLogData>>({
    queryKey: ["sys-oper-logs", query, page, pageSize],
    queryFn: () => {
      const params: Record<string, unknown> = { page, pageSize };
      if (query.title) params.title = query.title;
      if (query.operName) params.operName = query.operName;
      if (query.status !== "all") params.status = Number(query.status);
      return sysOperLogApi.list(params);
    },
  });
  const logs = result?.items ?? [];
  const total = result?.total ?? 0;

  const deleteMutation = useMutation({
    mutationFn: (id: number) => sysOperLogApi.remove(id),
    onSuccess: () => {
      toast.success(t("monitor.operLog.deleteSuccess"));
      setDeleteOpen(false);
      setDeletingId(null);
      queryClient.invalidateQueries({ queryKey: ["sys-oper-logs"] });
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.deleteFail")),
  });

  const cleanMutation = useMutation({
    mutationFn: () => sysOperLogApi.clean(),
    onSuccess: () => {
      toast.success(t("monitor.operLog.cleanSuccess"));
      setCleanOpen(false);
      setPage(1);
      queryClient.invalidateQueries({ queryKey: ["sys-oper-logs"] });
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.actionFail")),
  });

  const handleSearch = useCallback(() => {
    setPage(1);
    setQuery({ title, operName, status });
  }, [title, operName, status]);

  const handleReset = useCallback(() => {
    setTitle("");
    setOperName("");
    setStatus("all");
    setQuery({ title: "", operName: "", status: "all" });
    setPage(1);
  }, []);

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title icon={PageIcon}>{pageTitle}</SectionPageLayout.Title>
      <SectionPageLayout.Actions>
        <Button
          variant="destructive"
          size="sm"
          onClick={() => setCleanOpen(true)}
          disabled={logs.length === 0}
        >
          <Trash className="mr-2 h-4 w-4" />
          {t("monitor.operLog.clean")}
        </Button>
      </SectionPageLayout.Actions>
      <SectionPageLayout.Content>
        <div className="space-y-6">
          <OperLogSearch
            title={title}
            setTitle={setTitle}
            operName={operName}
            setOperName={setOperName}
            status={status}
            setStatus={setStatus}
            onSearch={handleSearch}
            onReset={handleReset}
          />

          <OperLogTable
            logs={logs}
            loading={isLoading}
            total={total}
            page={page}
            pageSize={pageSize}
            onPageChange={setPage}
            onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
            onViewDetail={(log) => { setSelectedLog(log); setDetailOpen(true); }}
            onDelete={(id) => { setDeletingId(id); setDeleteOpen(true); }}
          />

          <OperLogDetail open={detailOpen} onOpenChange={setDetailOpen} log={selectedLog} />

          <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t("common.confirmDeleteTitle")}</AlertDialogTitle>
                <AlertDialogDescription>
                  {t("monitor.operLog.deleteConfirm")} {t("common.cannotUndo")}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t("common.actions.cancel")}</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive hover:bg-destructive/90"
                  onClick={() => deletingId != null && deleteMutation.mutate(deletingId)}
                  disabled={deleteMutation.isPending}
                >
                  {deleteMutation.isPending ? t("common.deleting") : t("common.actions.delete")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <AlertDialog open={cleanOpen} onOpenChange={setCleanOpen}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>{t("monitor.operLog.clean")}</AlertDialogTitle>
                <AlertDialogDescription>
                  {t("monitor.operLog.cleanConfirm")}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t("common.actions.cancel")}</AlertDialogCancel>
                <AlertDialogAction
                  className="bg-destructive hover:bg-destructive/90"
                  onClick={() => cleanMutation.mutate()}
                  disabled={cleanMutation.isPending}
                >
                  {cleanMutation.isPending ? t("common.deleting") : t("common.actions.confirm")}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </SectionPageLayout.Content>
    </SectionPageLayout>
  );
}
