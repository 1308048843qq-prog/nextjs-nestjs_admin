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
import { sysLoginLogApi } from "@/lib/api";
import type { LoginLogData, PaginatedResult } from "../types";
import { LoginLogSearch } from "./components/loginlog-search";
import { LoginLogTable } from "./components/loginlog-table";

const PAGE_SIZE = 10;

export default function LoginLogPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  // Live filter inputs
  const [username, setUsername] = useState("");
  const [ipaddr, setIpaddr] = useState("");
  const [status, setStatus] = useState("all");

  // Committed query + pagination
  const [query, setQuery] = useState({
    username: "",
    ipaddr: "",
    status: "all",
  });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Dialog state
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [cleanOpen, setCleanOpen] = useState(false);

  // Page actions via context
  const { setActions } = usePageActions();

  // === Query ===
  const { data: result, isLoading } = useQuery<PaginatedResult<LoginLogData>>({
    queryKey: ["sys-login-logs", query, page, pageSize],
    queryFn: () => {
      const params: Record<string, unknown> = { page, pageSize };
      if (query.username) params.username = query.username;
      if (query.ipaddr) params.ipaddr = query.ipaddr;
      if (query.status !== "all") params.status = Number(query.status);
      return sysLoginLogApi.list(params);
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
        {t("monitor.loginLog.clean")}
      </Button>
    );
    return () => setActions(null);
  }, [logs.length, t, setActions]);

  // === Mutations ===
  const deleteMutation = useMutation({
    mutationFn: (id: number) => sysLoginLogApi.remove(id),
    onSuccess: () => {
      toast.success(t("monitor.loginLog.deleteSuccess"));
      setDeleteOpen(false);
      setDeletingId(null);
      queryClient.invalidateQueries({ queryKey: ["sys-login-logs"] });
    },
    onError: (err: any) =>
      toast.error(
        err?.response?.data?.message || t("monitor.loginLog.deleteFail")
      ),
  });

  const cleanMutation = useMutation({
    mutationFn: () => sysLoginLogApi.clean(),
    onSuccess: () => {
      toast.success(t("monitor.loginLog.cleanSuccess"));
      setCleanOpen(false);
      setPage(1);
      queryClient.invalidateQueries({ queryKey: ["sys-login-logs"] });
    },
    onError: (err: any) =>
      toast.error(
        err?.response?.data?.message || t("monitor.loginLog.cleanFail")
      ),
  });

  // === Handlers ===
  const handleSearch = useCallback(() => {
    setPage(1);
    setQuery({ username, ipaddr, status });
  }, [username, ipaddr, status]);

  const handleReset = useCallback(() => {
    setUsername("");
    setIpaddr("");
    setStatus("all");
    setQuery({ username: "", ipaddr: "", status: "all" });
    setPage(1);
  }, []);

  return (
    <div className="space-y-6">

      <LoginLogSearch
        username={username}
        setUsername={setUsername}
        ipaddr={ipaddr}
        setIpaddr={setIpaddr}
        status={status}
        setStatus={setStatus}
        onSearch={handleSearch}
        onReset={handleReset}
      />

      <LoginLogTable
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
        onDelete={(id) => {
          setDeletingId(id);
          setDeleteOpen(true);
        }}
      />

      {/* 删除单条日志 */}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("common.confirmDeleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("monitor.loginLog.deleteConfirm")} {t("common.cannotUndo")}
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
            <AlertDialogTitle>{t("monitor.loginLog.clean")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("monitor.loginLog.cleanConfirm")}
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
