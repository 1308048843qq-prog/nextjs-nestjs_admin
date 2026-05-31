"use client";

import { useState, useCallback, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { usePageActions } from "@/components/layout/components/page-actions-context";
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
import type { OperLogData, PaginatedResult } from "../types";
import { OperLogSearch } from "./components/operlog-search";
import { OperLogTable } from "./components/operlog-table";
import { OperLogDetail } from "./components/operlog-detail";

const PAGE_SIZE = 10;

export default function OperLogPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  // Live filter inputs
  const [title, setTitle] = useState("");
  const [operName, setOperName] = useState("");
  const [status, setStatus] = useState("all");

  // Committed query + pagination
  const [query, setQuery] = useState({
    title: "",
    operName: "",
    status: "all",
  });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Detail dialog
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedLog, setSelectedLog] = useState<OperLogData | null>(null);

  // Delete / clean dialogs
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [cleanOpen, setCleanOpen] = useState(false);

  // Page actions via context
  const { setActions } = usePageActions();

  // === Query ===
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

  // Set clean button as page action
  useEffect(() => {
    setActions(
      <Button
        variant="destructive"
        onClick={() => setCleanOpen(true)}
        disabled={logs.length === 0}
      >
        <Trash className="mr-2 h-4 w-4" />
        {t("monitor.operLog.clean")}
      </Button>
    );
    return () => setActions(null);
  }, [logs.length, t, setActions]);

  // === Mutations ===
  const deleteMutation = useMutation({
    mutationFn: (id: number) => sysOperLogApi.remove(id),
    onSuccess: () => {
      toast.success(t("monitor.operLog.deleteSuccess"));
      setDeleteOpen(false);
      setDeletingId(null);
      queryClient.invalidateQueries({ queryKey: ["sys-oper-logs"] });
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.deleteFail")),
  });

  const cleanMutation = useMutation({
    mutationFn: () => sysOperLogApi.clean(),
    onSuccess: () => {
      toast.success(t("monitor.operLog.cleanSuccess"));
      setCleanOpen(false);
      setPage(1);
      queryClient.invalidateQueries({ queryKey: ["sys-oper-logs"] });
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.actionFail")),
  });

  // === Handlers ===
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
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
        onViewDetail={(log) => {
          setSelectedLog(log);
          setDetailOpen(true);
        }}
        onDelete={(id) => {
          setDeletingId(id);
          setDeleteOpen(true);
        }}
      />

      <OperLogDetail
        open={detailOpen}
        onOpenChange={setDetailOpen}
        log={selectedLog}
      />

      {/* 删除单条日志 */}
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
              onClick={() =>
                deletingId != null && deleteMutation.mutate(deletingId)
              }
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending
                ? t("common.deleting")
                : t("common.actions.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 清空全部日志 */}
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
              {cleanMutation.isPending
                ? t("common.deleting")
                : t("common.actions.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
