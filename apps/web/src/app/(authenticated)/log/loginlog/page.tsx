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
import { sysLoginLogApi } from "@/lib/api";
import { useCurrentPageMeta } from "@/hooks/use-current-page-meta";
import { SectionPageLayout } from "@/components/layout/components/section-page-layout";
import type { LoginLogData, PaginatedResult } from "@/features/log/types";
import { LoginLogSearch } from "@/features/log/loginlog/components/loginlog-search";
import { LoginLogTable } from "@/features/log/loginlog/components/loginlog-table";

export default function LoginLogPage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { icon: PageIcon, title: pageTitle } = useCurrentPageMeta();

  const [username, setUsername] = useState("");
  const [ipaddr, setIpaddr] = useState("");
  const [status, setStatus] = useState("all");
  const [query, setQuery] = useState({ username: "", ipaddr: "", status: "all" });
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [cleanOpen, setCleanOpen] = useState(false);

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

  const deleteMutation = useMutation({
    mutationFn: (id: number) => sysLoginLogApi.remove(id),
    onSuccess: () => {
      toast.success(t("monitor.loginLog.deleteSuccess"));
      setDeleteOpen(false);
      setDeletingId(null);
      queryClient.invalidateQueries({ queryKey: ["sys-login-logs"] });
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("monitor.loginLog.deleteFail")),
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
      toast.error(err?.response?.data?.message || t("monitor.loginLog.cleanFail")),
  });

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
          {t("monitor.loginLog.clean")}
        </Button>
      </SectionPageLayout.Actions>
      <SectionPageLayout.Content>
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
            onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
            onDelete={(id) => { setDeletingId(id); setDeleteOpen(true); }}
          />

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
