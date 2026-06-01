"use client"

import { useState, useCallback, useMemo } from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { sysDeptApi } from "@/lib/api"
import { useCurrentPageMeta } from "@/hooks/use-current-page-meta"
import { SectionPageLayout } from "@/components/layout/components/section-page-layout"
import type { SysDept } from "@/types/system"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"

// 子组件导入
import { DeptSearch } from "./components/dept-search"
import { DeptTable } from "./components/dept-table"
import { DeptDialogs } from "./components/dept-dialogs"

interface DeptFormData {
  parentId: number | null
  deptName: string
  sort: number
  leader: string
  phone: string
  email: string
  status: number
}

const defaultFormData: DeptFormData = {
  parentId: null,
  deptName: "",
  sort: 0,
  leader: "",
  phone: "",
  email: "",
  status: 1,
}

export default function DeptManagementPage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [searchName, setSearchName] = useState("")
  const [searchStatus, setSearchStatus] = useState("")

  // 弹窗状态
  const [formOpen, setFormOpen] = useState(false)
  const [editingDept, setEditingDept] = useState<SysDept | null>(null)
  const [formData, setFormData] = useState<DeptFormData>(defaultFormData)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deletingDept, setDeletingDept] = useState<SysDept | null>(null)
  const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set())

  // 数据拉取
  const { data: deptTreeData, isLoading } = useQuery({
    queryKey: ["sys-dept-tree", searchName, searchStatus],
    queryFn: () => sysDeptApi.tree(), // 可以视需要在后端扩展模糊搜索参数
  })

  const { data: allDeptsData } = useQuery({
    queryKey: ["sys-dept-list"],
    queryFn: () => sysDeptApi.list(),
  })

  const deptTree: SysDept[] = deptTreeData?.data || deptTreeData || []
  const allDepts: SysDept[] = allDeptsData?.data || allDeptsData || []

  // 默认展开一级
  useMemo(() => {
    if (deptTree.length > 0 && expandedIds.size === 0) {
      setExpandedIds(new Set(deptTree.map((d) => d.id)))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Only initialize once when tree first loads
  }, [deptTree])

  // Mutations
  const createMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => sysDeptApi.create(data),
    onSuccess: () => {
      toast.success(t("system.dept.msg.createSuccess"))
      setFormOpen(false)
      queryClient.invalidateQueries({ queryKey: ["sys-dept"] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.createFail")),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Record<string, unknown> }) =>
      sysDeptApi.update(id, data),
    onSuccess: () => {
      toast.success(t("system.dept.msg.updateSuccess"))
      setFormOpen(false)
      setEditingDept(null)
      queryClient.invalidateQueries({ queryKey: ["sys-dept"] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.updateFail")),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => sysDeptApi.remove(id),
    onSuccess: () => {
      toast.success(t("system.dept.msg.deleteSuccess"))
      setDeleteDialogOpen(false)
      queryClient.invalidateQueries({ queryKey: ["sys-dept"] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.deleteFail")),
  })

  const toggleExpand = useCallback((id: number) => {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }, [])

  // 行动处理器
  const handleAdd = useCallback((parentId?: number) => {
    setEditingDept(null)
    setFormData({ ...defaultFormData, parentId: parentId ?? null })
    setFormOpen(true)
  }, [])

  const handleEdit = useCallback((dept: SysDept) => {
    setEditingDept(dept)
    setFormData({
      parentId: dept.parentId ?? null,
      deptName: dept.deptName,
      sort: dept.sort,
      leader: dept.leader || "",
      phone: dept.phone || "",
      email: dept.email || "",
      status: dept.status,
    })
    setFormOpen(true)
  }, [])

  const handleSubmit = useCallback(() => {
    if (!formData.deptName) {
      toast.error(t("system.dept.validation.deptNameRequired"))
      return
    }
    const data: Record<string, unknown> = {
      parentId: formData.parentId,
      deptName: formData.deptName,
      sort: formData.sort,
      leader: formData.leader || undefined,
      phone: formData.phone || undefined,
      email: formData.email || undefined,
      status: formData.status,
    }
    if (editingDept) {
      updateMutation.mutate({ id: editingDept.id, data })
    } else {
      createMutation.mutate(data)
    }
  }, [formData, editingDept, createMutation, updateMutation, t])

  const handleSearch = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["sys-dept-tree"] })
  }, [queryClient])

  const handleReset = useCallback(() => {
    setSearchName("")
    setSearchStatus("")
  }, [])

  const { icon: PageIcon, title: pageTitle } = useCurrentPageMeta()

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title icon={PageIcon}>{pageTitle}</SectionPageLayout.Title>
      <SectionPageLayout.Actions>
        <Button onClick={() => handleAdd()} size="sm">
          <Plus className="mr-1.5 h-4 w-4" />
          {t("system.dept.add")}
        </Button>
      </SectionPageLayout.Actions>
      <SectionPageLayout.Content>
        <div className="space-y-4">
        <DeptSearch
          searchName={searchName}
          setSearchName={setSearchName}
          searchStatus={searchStatus}
          setSearchStatus={setSearchStatus}
          onSearch={handleSearch}
          onReset={handleReset}
        />
        <DeptTable
          deptTree={deptTree}
          isLoading={isLoading}
          expandedIds={expandedIds}
          toggleExpand={toggleExpand}
          onEdit={handleEdit}
          onAddChild={handleAdd}
          onDelete={(d) => { setDeletingDept(d); setDeleteDialogOpen(true) }}
        />
      </div>

      <DeptDialogs
        formOpen={formOpen}
        setFormOpen={setFormOpen}
        editingDept={editingDept}
        formData={formData}
        setFormData={setFormData}
        allDepts={allDepts}
        onSubmit={handleSubmit}
        isPending={createMutation.isPending || updateMutation.isPending}
        deleteDialogOpen={deleteDialogOpen}
        setDeleteDialogOpen={setDeleteDialogOpen}
        deletingDept={deletingDept}
        onConfirmDelete={() => deletingDept && deleteMutation.mutate(deletingDept.id)}
        deletePending={deleteMutation.isPending}
      />
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
