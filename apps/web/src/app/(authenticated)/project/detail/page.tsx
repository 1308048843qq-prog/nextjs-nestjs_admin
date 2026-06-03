"use client"

import { Suspense, useCallback } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { projectApi, sysUserApi } from "@/lib/api"
import { useCurrentPageMeta } from "@/hooks/use-current-page-meta"
import { SectionPageLayout } from "@/components/layout/components/section-page-layout"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Spinner } from "@/components/ui/spinner"
import type { Project } from "@/types/project"
import type { SysUser } from "@/types/system"
import { ProjectGroupTree } from "../components/project-group-tree"
import { ProjectHeader } from "./components/project-header"
import { MembersTab } from "./components/members-tab"
import { StagesTab } from "./components/stages-tab"
import { TasksTab } from "./components/tasks-tab"
import { AttachmentsTab } from "./components/attachments-tab"
import { ActivityTab } from "./components/activity-tab"

function ProjectDetailContent() {
  const { t } = useTranslation()
  const router = useRouter()
  const searchParams = useSearchParams()
  const queryClient = useQueryClient()
  const id = Number(searchParams.get("id"))

  const { data: project, isLoading } = useQuery<Project>({
    queryKey: ["project", id],
    queryFn: () => projectApi.get(id),
    enabled: Number.isFinite(id) && id > 0,
  })

  const { data: usersResult } = useQuery({
    queryKey: ["project-user-options"],
    queryFn: () => sysUserApi.list({ page: 1, pageSize: 1000 }),
  })
  const users: SysUser[] = usersResult?.items || []

  const invalidateProject = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["project", id] })
  }, [queryClient, id])

  const statusMutation = useMutation({
    mutationFn: (status: number) => projectApi.changeStatus(id, status),
    onSuccess: () => {
      toast.success(t("project.msg.statusUpdated"))
      invalidateProject()
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.updateFail")),
  })

  const { icon: PageIcon, title: pageTitle } = useCurrentPageMeta()
  const handleBack = useCallback(() => router.push("/project/list"), [router])
  // 左侧项目组树：点击分组跳回列表并按该分组筛选
  const handleSelectGroup = useCallback(
    (gid: number | null) =>
      router.push(gid != null ? `/project/list?groupId=${gid}` : "/project/list"),
    [router],
  )

  if (!Number.isFinite(id) || id <= 0) {
    return (
      <div className="flex h-60 items-center justify-center text-muted-foreground">
        {t("project.invalidId")}
      </div>
    )
  }

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title icon={PageIcon}>{pageTitle}</SectionPageLayout.Title>
      <SectionPageLayout.Content>
        {isLoading || !project ? (
          <div className="flex h-60 items-center justify-center">
            <Spinner />
          </div>
        ) : (
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
            <ProjectGroupTree
              selectedId={project.groupId ?? null}
              onSelect={handleSelectGroup}
              className="shrink-0 lg:w-60"
            />
            <div className="min-w-0 flex-1 space-y-4">
            <ProjectHeader
              project={project}
              onBack={handleBack}
              onChangeStatus={(s) => statusMutation.mutate(s)}
            />
            <Tabs defaultValue="members">
              <TabsList>
                <TabsTrigger value="members">{t("project.tab.members")}</TabsTrigger>
                <TabsTrigger value="stages">{t("project.tab.stages")}</TabsTrigger>
                <TabsTrigger value="tasks">{t("project.tab.tasks")}</TabsTrigger>
                <TabsTrigger value="attachments">{t("project.tab.attachments")}</TabsTrigger>
                <TabsTrigger value="activity">{t("project.tab.activity")}</TabsTrigger>
              </TabsList>
              <TabsContent value="members" className="pt-4">
                <MembersTab projectId={id} users={users} onMutated={invalidateProject} />
              </TabsContent>
              <TabsContent value="stages" className="pt-4">
                <StagesTab projectId={id} users={users} onMutated={invalidateProject} />
              </TabsContent>
              <TabsContent value="tasks" className="pt-4">
                <TasksTab projectId={id} users={users} onMutated={invalidateProject} />
              </TabsContent>
              <TabsContent value="attachments" className="pt-4">
                <AttachmentsTab projectId={id} onMutated={invalidateProject} />
              </TabsContent>
              <TabsContent value="activity" className="pt-4">
                <ActivityTab projectId={id} users={users} />
              </TabsContent>
            </Tabs>
            </div>
          </div>
        )}
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}

export default function ProjectDetailPage() {
  return (
    <Suspense fallback={null}>
      <ProjectDetailContent />
    </Suspense>
  )
}
