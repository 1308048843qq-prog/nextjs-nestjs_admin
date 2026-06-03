"use client"

import { Suspense, useState, useCallback } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { projectApi, sysUserApi } from "@/lib/api"
import { useCurrentPageMeta } from "@/hooks/use-current-page-meta"
import { usePermissions } from "@/hooks/use-permissions"
import { SectionPageLayout } from "@/components/layout/components/section-page-layout"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Plus } from "lucide-react"
import type { Project, ProjectQueryParams } from "@/types/project"
import type { SysUser } from "@/types/system"
import { ProjectSearch, type ProjectSearchForm } from "./components/project-search"
import { ProjectTable } from "./components/project-table"
import { ProjectFormDialog, type ProjectFormData } from "./components/project-form-dialog"
import { ProjectGroupTree } from "../components/project-group-tree"

const defaultForm: ProjectFormData = {
  projectNo: "",
  name: "",
  projectType: "",
  priority: 2,
  status: 0,
  ownerId: null,
  groupId: null,
  description: "",
  planStart: "",
  planEnd: "",
  remark: "",
}

function ProjectListContent() {
  const { t } = useTranslation()
  const router = useRouter()
  const searchParams = useSearchParams()
  const queryClient = useQueryClient()
  const { hasPermission } = usePermissions()

  const [queryParams, setQueryParams] = useState<ProjectQueryParams>({ page: 1, pageSize: 10 })
  const [searchForm, setSearchForm] = useState<ProjectSearchForm>({
    name: "",
    projectNo: "",
    status: "",
    priority: "",
  })
  // 左侧项目组树选中的分组 id；null 表示「全部」；初始值取自 URL（详情页跳转携带）
  const initialGroupId = (() => {
    const g = searchParams.get("groupId")
    return g != null && g !== "" ? Number(g) : null
  })()
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(initialGroupId)

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Project | null>(null)
  const [formData, setFormData] = useState<ProjectFormData>(defaultForm)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState<Project | null>(null)

  const { data: result } = useQuery({
    queryKey: ["projects", queryParams, searchForm, selectedGroupId],
    queryFn: () => {
      const params: Record<string, unknown> = { ...queryParams }
      if (searchForm.name) params.name = searchForm.name
      if (searchForm.projectNo) params.projectNo = searchForm.projectNo
      if (searchForm.status && searchForm.status !== "all") params.status = Number(searchForm.status)
      if (searchForm.priority && searchForm.priority !== "all") params.priority = Number(searchForm.priority)
      if (selectedGroupId != null) params.groupId = selectedGroupId
      return projectApi.list(params)
    },
  })

  const { data: usersResult } = useQuery({
    queryKey: ["project-user-options"],
    queryFn: () => sysUserApi.list({ page: 1, pageSize: 1000 }),
  })

  const items: Project[] = result?.items || []
  const total: number = result?.total || 0
  const users: SysUser[] = usersResult?.items || []

  const createMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => projectApi.create(data),
    onSuccess: () => {
      toast.success(t("project.msg.createSuccess"))
      setFormOpen(false)
      queryClient.invalidateQueries({ queryKey: ["projects"] })
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.createFail")),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Record<string, unknown> }) =>
      projectApi.update(id, data),
    onSuccess: () => {
      toast.success(t("project.msg.updateSuccess"))
      setFormOpen(false)
      setEditing(null)
      queryClient.invalidateQueries({ queryKey: ["projects"] })
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.updateFail")),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => projectApi.remove(id),
    onSuccess: () => {
      toast.success(t("common.deleteSuccess"))
      setDeleteOpen(false)
      setDeleting(null)
      queryClient.invalidateQueries({ queryKey: ["projects"] })
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.deleteFail")),
  })

  const handleSearch = useCallback(() => setQueryParams((p) => ({ ...p, page: 1 })), [])
  const handleReset = useCallback(() => {
    setSearchForm({ name: "", projectNo: "", status: "", priority: "" })
    setSelectedGroupId(null)
    setQueryParams({ page: 1, pageSize: 10 })
  }, [])

  const handleSelectGroup = useCallback((id: number | null) => {
    setSelectedGroupId(id)
    setQueryParams((p) => ({ ...p, page: 1 }))
  }, [])

  const handleAdd = useCallback(() => {
    setEditing(null)
    setFormData(defaultForm)
    setFormOpen(true)
  }, [])

  const handleEdit = useCallback((project: Project) => {
    setEditing(project)
    setFormData({
      projectNo: project.projectNo,
      name: project.name,
      projectType: project.projectType || "",
      priority: project.priority,
      status: project.status,
      ownerId: project.ownerId ?? null,
      groupId: project.groupId ?? null,
      description: project.description || "",
      planStart: project.planStart || "",
      planEnd: project.planEnd || "",
      remark: project.remark || "",
    })
    setFormOpen(true)
  }, [])

  const handleView = useCallback(
    (project: Project) => router.push(`/project/detail?id=${project.id}`),
    [router]
  )

  const handleSubmit = useCallback(() => {
    if (!formData.name.trim()) {
      toast.error(t("project.validation.nameRequired"))
      return
    }
    const data: Record<string, unknown> = {
      name: formData.name.trim(),
      projectType: formData.projectType || undefined,
      priority: formData.priority,
      ownerId: formData.ownerId ?? undefined,
      groupId: formData.groupId ?? null,
      description: formData.description || undefined,
      planStart: formData.planStart || undefined,
      planEnd: formData.planEnd || undefined,
    }
    if (editing) {
      data.status = formData.status
      updateMutation.mutate({ id: editing.id, data })
    } else {
      if (formData.projectNo.trim()) data.projectNo = formData.projectNo.trim()
      createMutation.mutate(data)
    }
  }, [formData, editing, createMutation, updateMutation, t])

  const { icon: PageIcon, title: pageTitle } = useCurrentPageMeta()

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title icon={PageIcon}>{pageTitle}</SectionPageLayout.Title>
      <SectionPageLayout.Actions>
        {hasPermission("project:project:create") && (
          <Button onClick={handleAdd} size="sm">
            <Plus className="mr-1.5 h-4 w-4" />
            {t("project.add")}
          </Button>
        )}
      </SectionPageLayout.Actions>
      <SectionPageLayout.Content>
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
          <ProjectGroupTree
            selectedId={selectedGroupId}
            onSelect={handleSelectGroup}
            className="shrink-0 lg:w-60"
          />
          <div className="min-w-0 flex-1 space-y-4">
            <ProjectSearch
              searchForm={searchForm}
              setSearchForm={setSearchForm}
              onSearch={handleSearch}
              onReset={handleReset}
            />
            <ProjectTable
              items={items}
              total={total}
              queryParams={queryParams}
              setQueryParams={setQueryParams}
              onView={handleView}
              onEdit={handleEdit}
              onDelete={(p) => {
                setDeleting(p)
                setDeleteOpen(true)
              }}
            />
          </div>
        </div>

        <ProjectFormDialog
          open={formOpen}
          setOpen={setFormOpen}
          isEdit={!!editing}
          formData={formData}
          setFormData={setFormData}
          users={users}
          onSubmit={handleSubmit}
          isPending={createMutation.isPending || updateMutation.isPending}
        />

        <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("project.deleteTitle")}</AlertDialogTitle>
              <AlertDialogDescription>
                {t("project.deleteConfirm", { name: deleting?.name })}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("common.actions.cancel")}</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => deleting && deleteMutation.mutate(deleting.id)}
                disabled={deleteMutation.isPending}
              >
                {t("common.actions.confirm")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}

export default function ProjectListPage() {
  return (
    <Suspense fallback={null}>
      <ProjectListContent />
    </Suspense>
  )
}
