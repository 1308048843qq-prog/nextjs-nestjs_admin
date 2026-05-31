"use client";

import { useState, useCallback } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Settings, History, Trash } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { sysJobApi } from "@/lib/api";
import { jobStatusKey } from "@/lib/i18n-enums";
import { Search, RotateCcw } from "lucide-react";

import type { JobData, JobLogData, JobFormData, PaginatedResult } from "./types";
import { JobSearch } from "./components/job-search";
import { JobTable } from "./components/job-table";
import { JobDialogs } from "./components/job-dialogs";
import { JobLogTable } from "./components/joblog-table";
import { JobLogDetail } from "./components/joblog-detail";

const PAGE_SIZE = 10;

const defaultJobForm: JobFormData = {
  jobName: "",
  jobGroup: "DEFAULT",
  invokeTarget: "",
  cronExpression: "",
  concurrent: 1,
  status: 0,
  remark: "",
};

export default function JobManagePage() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("jobs");

  // === Jobs filters (input vs committed) ===
  const [jobForm, setJobForm] = useState({ name: "", status: "all" });
  const [jobQuery, setJobQuery] = useState({ name: "", status: "all" });

  // === Job form / delete dialogs ===
  const [formOpen, setFormOpen] = useState(false);
  const [formData, setFormData] = useState<JobFormData>(defaultJobForm);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletingJob, setDeletingJob] = useState<JobData | null>(null);

  // === Logs filters / pagination ===
  const [logForm, setLogForm] = useState({ jobName: "", status: "all" });
  const [logQuery, setLogQuery] = useState({ jobName: "", status: "all" });
  const [logPage, setLogPage] = useState(1);
  const [logPageSize, setLogPageSize] = useState(10);

  // === Log dialogs ===
  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedLog, setSelectedLog] = useState<JobLogData | null>(null);
  const [logDeleteOpen, setLogDeleteOpen] = useState(false);
  const [deletingLog, setDeletingLog] = useState<JobLogData | null>(null);
  const [cleanOpen, setCleanOpen] = useState(false);

  // === Queries ===
  const { data: jobsResult, isLoading: jobsLoading } = useQuery<
    PaginatedResult<JobData>
  >({
    queryKey: ["sys-jobs", jobQuery],
    queryFn: () => {
      const params: Record<string, unknown> = {};
      if (jobQuery.name) params.name = jobQuery.name;
      if (jobQuery.status !== "all") params.status = Number(jobQuery.status);
      return sysJobApi.list(params);
    },
    enabled: activeTab === "jobs",
  });
  const jobs = jobsResult?.items ?? [];

  const { data: logResult, isLoading: logsLoading } = useQuery<
    PaginatedResult<JobLogData>
  >({
    queryKey: ["sys-job-logs", logQuery, logPage, logPageSize],
    queryFn: () => {
      const params: Record<string, unknown> = {
        page: logPage,
        pageSize: logPageSize,
      };
      if (logQuery.jobName) params.jobName = logQuery.jobName;
      if (logQuery.status !== "all") params.status = Number(logQuery.status);
      return sysJobApi.logList(params);
    },
    enabled: activeTab === "logs",
  });
  const logs = logResult?.items ?? [];
  const logTotal = logResult?.total ?? 0;

  // === Mutations ===
  const createMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => sysJobApi.create(data),
    onSuccess: () => {
      toast.success(t("monitor.job.msg.createSuccess"));
      setFormOpen(false);
      queryClient.invalidateQueries({ queryKey: ["sys-jobs"] });
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("monitor.job.msg.saveFail")),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Record<string, unknown> }) =>
      sysJobApi.update(id, data),
    onSuccess: () => {
      toast.success(t("monitor.job.msg.updateSuccess"));
      setFormOpen(false);
      queryClient.invalidateQueries({ queryKey: ["sys-jobs"] });
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("monitor.job.msg.saveFail")),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => sysJobApi.remove(id),
    onSuccess: () => {
      toast.success(t("monitor.job.msg.deleteSuccess"));
      setDeleteOpen(false);
      setDeletingJob(null);
      queryClient.invalidateQueries({ queryKey: ["sys-jobs"] });
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.deleteFail")),
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: number }) =>
      sysJobApi.changeStatus(id, status),
    onMutate: (vars) => {
      queryClient.cancelQueries({ queryKey: ["sys-jobs", jobQuery] })
      const previousJobs = queryClient.getQueryData(["sys-jobs", jobQuery])
      queryClient.setQueryData(["sys-jobs", jobQuery], (old: any) => {
        if (!old) return old
        const oldItems = old.items || old.data?.items || []
        const newItems = oldItems.map((item: any) =>
          item.id === vars.id ? { ...item, status: vars.status } : item
        )
        if (old.data) {
          return { ...old, data: { ...old.data, items: newItems } }
        }
        return { ...old, items: newItems }
      })
      return { previousJobs }
    },
    onError: (err: any, _vars, context) => {
      if (context?.previousJobs) {
        queryClient.setQueryData(["sys-jobs", jobQuery], context.previousJobs)
      }
      toast.error(err?.response?.data?.message || t("monitor.job.msg.statusFail"))
    },
    onSuccess: (_data, vars) => {
      toast.success(
        t("monitor.job.msg.statusChanged", { status: t(jobStatusKey(vars.status)) })
      )
    },
  })

  const runMutation = useMutation({
    mutationFn: (id: number) => sysJobApi.runOnce(id),
    onSuccess: () => toast.success(t("monitor.job.runSuccess")),
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("monitor.job.runFail")),
  });

  const logDeleteMutation = useMutation({
    mutationFn: (id: number) => sysJobApi.logRemove(id),
    onSuccess: () => {
      toast.success(t("monitor.job.log.deleteSuccess"));
      setLogDeleteOpen(false);
      setDeletingLog(null);
      queryClient.invalidateQueries({ queryKey: ["sys-job-logs"] });
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.deleteFail")),
  });

  const logCleanMutation = useMutation({
    mutationFn: () => sysJobApi.logClean(),
    onSuccess: () => {
      toast.success(t("monitor.job.log.cleanSuccess"));
      setCleanOpen(false);
      setLogPage(1);
      queryClient.invalidateQueries({ queryKey: ["sys-job-logs"] });
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.actionFail")),
  });

  // === Handlers ===
  const handleJobSearch = useCallback(() => setJobQuery(jobForm), [jobForm]);
  const handleJobReset = useCallback(() => {
    setJobForm({ name: "", status: "all" });
    setJobQuery({ name: "", status: "all" });
  }, []);

  const handleAdd = useCallback(() => {
    setFormData(defaultJobForm);
    setFormOpen(true);
  }, []);

  const handleEdit = useCallback((job: JobData) => {
    setFormData({
      id: job.id,
      jobName: job.jobName,
      jobGroup: job.jobGroup,
      invokeTarget: job.invokeTarget,
      cronExpression: job.cronExpression,
      concurrent: job.concurrent,
      status: job.status,
      remark: job.remark || "",
    });
    setFormOpen(true);
  }, []);

  const handleSubmit = useCallback(() => {
    if (
      !formData.jobName ||
      !formData.invokeTarget ||
      !formData.cronExpression
    ) {
      toast.error(t("monitor.job.msg.requiredFields"));
      return;
    }
    const data: Record<string, unknown> = {
      jobName: formData.jobName,
      jobGroup: formData.jobGroup,
      invokeTarget: formData.invokeTarget,
      cronExpression: formData.cronExpression,
      concurrent: formData.concurrent,
      status: formData.status,
      remark: formData.remark || undefined,
    };
    if (formData.id) {
      updateMutation.mutate({ id: formData.id, data });
    } else {
      createMutation.mutate(data);
    }
  }, [formData, createMutation, updateMutation, t]);

  const handleLogSearch = useCallback(() => {
    setLogPage(1);
    setLogQuery(logForm);
  }, [logForm]);
  const handleLogReset = useCallback(() => {
    setLogForm({ jobName: "", status: "all" });
    setLogQuery({ jobName: "", status: "all" });
    setLogPage(1);
  }, []);

  return (
    <div className="space-y-6">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid max-w-[400px] grid-cols-2">
          <TabsTrigger value="jobs">
            <Settings className="mr-2 h-4 w-4" />
            {t("monitor.job.jobsTab")}
          </TabsTrigger>
          <TabsTrigger value="logs">
            <History className="mr-2 h-4 w-4" />
            {t("monitor.job.logsTab")}
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: 任务列表 */}
        <TabsContent value="jobs" className="space-y-4">
          <JobSearch
            searchForm={jobForm}
            setSearchForm={setJobForm}
            onSearch={handleJobSearch}
            onReset={handleJobReset}
            onAdd={handleAdd}
          />
          <JobTable
            jobs={jobs}
            loading={jobsLoading}
            onEdit={handleEdit}
            onDelete={(job) => {
              setDeletingJob(job);
              setDeleteOpen(true);
            }}
            onRunOnce={(job) => runMutation.mutate(job.id)}
            onToggleStatus={(job, checked) =>
              statusMutation.mutate({ id: job.id, status: checked ? 1 : 0 })
            }
          />
        </TabsContent>

        {/* Tab 2: 调度日志 */}
        <TabsContent value="logs" className="space-y-4">
          <div className="bg-card flex flex-wrap items-center gap-4 rounded-lg border p-4">
            <div className="flex items-center gap-2">
              <span className="shrink-0 text-sm font-medium">
                {t("monitor.job.log.fields.jobName")}:
              </span>
              <Input
                placeholder={t("monitor.job.placeholder.jobName")}
                value={logForm.jobName}
                onChange={(e) =>
                  setLogForm((p) => ({ ...p, jobName: e.target.value }))
                }
                onKeyDown={(e) => e.key === "Enter" && handleLogSearch()}
                className="h-9 w-40"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="shrink-0 text-sm font-medium">
                {t("monitor.job.log.fields.status")}:
              </span>
              <Select
                value={logForm.status}
                onValueChange={(v: string | null) =>
                  setLogForm((p) => ({ ...p, status: v ?? "all" }))
                }
              >
                <SelectTrigger className="h-9 w-32">
                  <SelectValue placeholder={t("common.status.all")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("common.status.all")}</SelectItem>
                  <SelectItem value="0">
                    {t("monitor.job.log.statusNormal")}
                  </SelectItem>
                  <SelectItem value="1">
                    {t("monitor.job.log.statusError")}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" onClick={handleLogSearch} className="h-9">
                <Search className="mr-1 h-3.5 w-3.5" />
                {t("common.actions.search")}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={handleLogReset}
                className="h-9"
              >
                <RotateCcw className="mr-1 h-3.5 w-3.5" />
                {t("common.actions.reset")}
              </Button>
            </div>
            <div className="ml-auto">
              <Button
                variant="destructive"
                size="sm"
                className="h-9"
                onClick={() => setCleanOpen(true)}
                disabled={logs.length === 0}
              >
                <Trash className="mr-1.5 h-4 w-4" />
                {t("monitor.job.log.clean")}
              </Button>
            </div>
          </div>

          <JobLogTable
            logs={logs}
            loading={logsLoading}
            total={logTotal}
            page={logPage}
            pageSize={logPageSize}
            onPageChange={setLogPage}
            onPageSizeChange={(size) => {
              setLogPageSize(size);
              setLogPage(1);
            }}
            onViewDetail={(log) => {
              setSelectedLog(log);
              setDetailOpen(true);
            }}
            onDelete={(log) => {
              setDeletingLog(log);
              setLogDeleteOpen(true);
            }}
          />
        </TabsContent>
      </Tabs>

      {/* 任务表单 + 删除确认 */}
      <JobDialogs
        formOpen={formOpen}
        setFormOpen={setFormOpen}
        formData={formData}
        setFormData={setFormData}
        onSubmit={handleSubmit}
        isPending={createMutation.isPending || updateMutation.isPending}
        deleteOpen={deleteOpen}
        setDeleteOpen={setDeleteOpen}
        deletingJob={deletingJob}
        onConfirmDelete={() => deletingJob && deleteMutation.mutate(deletingJob.id)}
        deletePending={deleteMutation.isPending}
      />

      {/* 调度日志详情 */}
      <JobLogDetail
        open={detailOpen}
        onOpenChange={setDetailOpen}
        log={selectedLog}
      />

      {/* 删除单条日志 */}
      <AlertDialog open={logDeleteOpen} onOpenChange={setLogDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("common.confirmDeleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("monitor.job.log.deleteConfirm")} {t("common.cannotUndo")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.actions.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90"
              onClick={() => deletingLog && logDeleteMutation.mutate(deletingLog.id)}
              disabled={logDeleteMutation.isPending}
            >
              {logDeleteMutation.isPending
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
            <AlertDialogTitle>{t("monitor.job.log.clean")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("monitor.job.log.cleanConfirm")} {t("common.cannotUndo")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.actions.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90"
              onClick={() => logCleanMutation.mutate()}
              disabled={logCleanMutation.isPending}
            >
              {logCleanMutation.isPending
                ? t("common.deleting")
                : t("common.actions.confirm")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
