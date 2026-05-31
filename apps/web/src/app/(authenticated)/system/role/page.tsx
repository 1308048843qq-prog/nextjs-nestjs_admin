"use client"

import { useState, useCallback } from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { sysRoleApi, sysMenuApi } from "@/lib/api"
import { useCurrentPageMeta } from "@/hooks/use-current-page-meta"
import { SectionPageLayout } from "@/components/layout/components/section-page-layout"
import type { SysRole, RoleQueryParams } from "@/types/system"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"

// 子组件导入
import { RoleSearch } from "./components/role-search"
import { RoleTable } from "./components/role-table"
import { RoleDialogs } from "./components/role-dialogs"

interface RoleFormData {
  name: string
  code: string
  status: number
  remark: string
  menuIds: number[]
}

const defaultFormData: RoleFormData = {
  name: "",
  code: "",
  status: 1,
  remark: "",
  menuIds: [],
}

export default function RoleManagementPage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()

  // 查询与状态管理
  const [queryParams, setQueryParams] = useState<RoleQueryParams>({
    page: 1,
    pageSize: 10,
  })
  const [searchForm, setSearchForm] = useState({
    name: "",
    code: "",
    status: "",
  })

  // 弹窗状态
  const [formOpen, setFormOpen] = useState(false)
  const [editingRole, setEditingRole] = useState<SysRole | null>(null)
  const [formData, setFormData] = useState<RoleFormData>(defaultFormData)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deletingRole, setDeletingRole] = useState<SysRole | null>(null)
  const [menuDialogOpen, setMenuDialogOpen] = useState(false)
  const [menuTargetRole, setMenuTargetRole] = useState<SysRole | null>(null)
  const [menuSelectedIds, setMenuSelectedIds] = useState<number[]>([])

  // 数据拉取
  const { data: roleResult, isLoading } = useQuery({
    queryKey: ["sys-roles", queryParams],
    queryFn: () => sysRoleApi.list(queryParams as Record<string, unknown>),
  })

  const { data: menuTreeData } = useQuery({
    queryKey: ["sys-menu-tree"],
    queryFn: () => sysMenuApi.tree(),
  })

  const items: SysRole[] = roleResult?.items || roleResult?.data?.items || []
  const total = roleResult?.total || roleResult?.data?.total || 0
  const menuTree = menuTreeData?.data || menuTreeData || []

  // CRUD mutations
  const createMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => sysRoleApi.create(data),
    onSuccess: () => {
      toast.success(t("system.role.msg.createSuccess"))
      setFormOpen(false)
      queryClient.invalidateQueries({ queryKey: ["sys-roles"] })
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Record<string, unknown> }) =>
      sysRoleApi.update(id, data),
    onSuccess: () => {
      toast.success(t("system.role.msg.updateSuccess"))
      setFormOpen(false)
      setEditingRole(null)
      queryClient.invalidateQueries({ queryKey: ["sys-roles"] })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => sysRoleApi.remove(id),
    onSuccess: () => {
      toast.success(t("system.role.msg.deleteSuccess"))
      setDeleteDialogOpen(false)
      queryClient.invalidateQueries({ queryKey: ["sys-roles"] })
    },
  })

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: number }) =>
      sysRoleApi.changeStatus(id, status),
    onSuccess: () => {
      toast.success(t("system.user.msg.statusSuccess"))
      queryClient.invalidateQueries({ queryKey: ["sys-roles"] })
    },
  })

  const assignMenusMutation = useMutation({
    mutationFn: ({ id, menuIds }: { id: number; menuIds: number[] }) =>
      sysRoleApi.assignMenus(id, menuIds),
    onSuccess: () => {
      toast.success(t("system.role.msg.assignSuccess"))
      setMenuDialogOpen(false)
    },
  })

  // 行动处理器
  const handleSearch = useCallback(() => {
    setQueryParams((prev) => ({
      ...prev,
      page: 1,
      name: searchForm.name || undefined,
      code: searchForm.code || undefined,
      status: searchForm.status && searchForm.status !== "all" ? Number(searchForm.status) : undefined,
    }))
  }, [searchForm])

  const handleReset = useCallback(() => {
    setSearchForm({ name: "", code: "", status: "" })
    setQueryParams({ page: 1, pageSize: 10 })
  }, [])

  const handleAdd = useCallback(() => {
    setEditingRole(null)
    setFormData(defaultFormData)
    setFormOpen(true)
  }, [])

  const handleEdit = useCallback(async (role: SysRole) => {
    try {
      const detail = await sysRoleApi.get(role.id)
      const r = detail.data || detail
      setEditingRole(r)
      setFormData({
        name: r.name,
        code: r.code,
        status: r.status ?? 1,
        remark: r.remark || "",
        menuIds: r.menuIds || [],
      })
      setFormOpen(true)
    } catch {
      toast.error(t("system.role.msg.fetchDetailFail") || t("common.loadFail"))
    }
  }, [t])

  const handleSubmit = useCallback(() => {
    if (!formData.name || !formData.code) {
      toast.error(t("system.role.validation.nameRequired") || t("system.role.validation.codeRequired"))
      return
    }
    const data: Record<string, unknown> = {
      name: formData.name,
      code: formData.code,
      status: formData.status,
      remark: formData.remark || undefined,
    }
    if (editingRole) {
      updateMutation.mutate({ id: editingRole.id, data })
    } else {
      createMutation.mutate(data)
    }
  }, [formData, editingRole, createMutation, updateMutation, t])

  const handleAssignMenus = useCallback(async (role: SysRole) => {
    try {
      const detail = await sysRoleApi.get(role.id)
      const r = detail.data || detail
      setMenuTargetRole(r)
      setMenuSelectedIds(r.menuIds || [])
      setMenuDialogOpen(true)
    } catch {
      toast.error(t("system.role.msg.fetchDetailFail") || t("common.loadFail"))
    }
  }, [t])

  const toggleMenuId = useCallback((id: number) => {
    setMenuSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    )
  }, [])

  const { icon: PageIcon, title: pageTitle } = useCurrentPageMeta()

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title icon={PageIcon}>{pageTitle}</SectionPageLayout.Title>
      <SectionPageLayout.Actions>
        <Button onClick={handleAdd} size="sm">
          <Plus className="mr-1.5 h-4 w-4" />
          {t("system.role.add")}
        </Button>
      </SectionPageLayout.Actions>
      <SectionPageLayout.Content>
        <div className="space-y-4">
          <RoleSearch
            searchForm={searchForm}
            setSearchForm={setSearchForm}
            onSearch={handleSearch}
            onReset={handleReset}
          />
          <RoleTable
            items={items}
            total={total}
            isLoading={isLoading}
            queryParams={queryParams}
            setQueryParams={setQueryParams}
            onEdit={handleEdit}
            onAssignMenus={handleAssignMenus}
            onDelete={(r) => { setDeletingRole(r); setDeleteDialogOpen(true) }}
            onStatusChange={(id, s) => statusMutation.mutate({ id, status: s })}
          />
          <RoleDialogs
            formOpen={formOpen}
            setFormOpen={setFormOpen}
            editingRole={editingRole}
            formData={formData}
            setFormData={setFormData}
            onSubmit={handleSubmit}
            isPending={createMutation.isPending || updateMutation.isPending}
            deleteDialogOpen={deleteDialogOpen}
            setDeleteDialogOpen={setDeleteDialogOpen}
            deletingRole={deletingRole}
            onConfirmDelete={() => deletingRole && deleteMutation.mutate(deletingRole.id)}
            deletePending={deleteMutation.isPending}
            menuDialogOpen={menuDialogOpen}
            setMenuDialogOpen={setMenuDialogOpen}
            menuTargetRole={menuTargetRole}
            menuTree={menuTree}
            menuSelectedIds={menuSelectedIds}
            onToggleMenuId={toggleMenuId}
            onConfirmAssignMenus={() => menuTargetRole && assignMenusMutation.mutate({ id: menuTargetRole.id, menuIds: menuSelectedIds })}
            assignMenusPending={assignMenusMutation.isPending}
          />
        </div>
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
