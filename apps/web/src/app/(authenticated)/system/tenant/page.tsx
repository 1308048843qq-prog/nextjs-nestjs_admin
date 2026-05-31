"use client"

import { useState, useCallback } from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { sysTenantApi } from "@/lib/api"
import { useCurrentPageMeta } from "@/hooks/use-current-page-meta"
import { SectionPageLayout } from "@/components/layout/components/section-page-layout"
import type { SysTenant } from "@/types/system"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"

// 子组件导入
import { TenantSearch } from "./components/tenant-search"
import { TenantTable } from "./components/tenant-table"
import { TenantDialogs } from "./components/tenant-dialogs"

interface TenantFormData {
  tenantName: string
  tenantCode: string
  contactName: string
  contactPhone: string
  status: number
  remark: string
}

const defaultFormData: TenantFormData = {
  tenantName: "",
  tenantCode: "",
  contactName: "",
  contactPhone: "",
  status: 1,
  remark: "",
}

export default function TenantManagementPage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  // 查询与状态管理
  const [queryParams, setQueryParams] = useState({
    page: 1,
    pageSize: 10,
  })
  const [searchForm, setSearchForm] = useState({
    tenantName: "",
    status: "",
  })

  // 弹窗状态
  const [formOpen, setFormOpen] = useState(false)
  const [editingTenant, setEditingTenant] = useState<SysTenant | null>(null)
  const [formData, setFormData] = useState<TenantFormData>(defaultFormData)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deletingTenant, setDeletingTenant] = useState<SysTenant | null>(null)

  // 数据拉取
  const { data: result, isLoading } = useQuery({
    queryKey: ["sys-tenants", queryParams, searchForm],
    queryFn: () => {
      const params: Record<string, unknown> = { ...queryParams }
      if (searchForm.tenantName) params.tenantName = searchForm.tenantName
      if (searchForm.status && searchForm.status !== "all") {
        params.status = Number(searchForm.status)
      }
      return sysTenantApi.list(params)
    },
  })

  const items: SysTenant[] = result?.items || result?.data?.items || []
  const total = result?.total || result?.data?.total || 0

  // Mutations
  const createMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => sysTenantApi.create(data),
    onSuccess: () => {
      toast.success(t("system.tenant.msg.createSuccess"))
      setFormOpen(false)
      queryClient.invalidateQueries({ queryKey: ["sys-tenants"] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.createFail")),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Record<string, unknown> }) =>
      sysTenantApi.update(id, data),
    onSuccess: () => {
      toast.success(t("system.tenant.msg.updateSuccess"))
      setFormOpen(false)
      setEditingTenant(null)
      queryClient.invalidateQueries({ queryKey: ["sys-tenants"] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.updateFail")),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => sysTenantApi.remove(id),
    onSuccess: () => {
      toast.success(t("system.tenant.msg.deleteSuccess"))
      setDeleteDialogOpen(false)
      queryClient.invalidateQueries({ queryKey: ["sys-tenants"] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.deleteFail")),
  })

  // 行动处理器
  const handleSearch = useCallback(() => {
    setQueryParams((p) => ({ ...p, page: 1 }))
  }, [])

  const handleReset = useCallback(() => {
    setSearchForm({ tenantName: "", status: "" })
    setQueryParams({ page: 1, pageSize: 10 })
  }, [])

  const handleAdd = useCallback(() => {
    setEditingTenant(null)
    setFormData(defaultFormData)
    setFormOpen(true)
  }, [])

  const handleEdit = useCallback((tenant: SysTenant) => {
    setEditingTenant(tenant)
    setFormData({
      tenantName: tenant.tenantName,
      tenantCode: tenant.tenantCode,
      contactName: tenant.contactName || "",
      contactPhone: tenant.contactPhone || "",
      status: tenant.status,
      remark: tenant.remark || "",
    })
    setFormOpen(true)
  }, [])

  const handleSubmit = useCallback(() => {
    if (!formData.tenantName) {
      toast.error(t("system.tenant.validation.tenantNameRequired"))
      return
    }
    if (!formData.tenantCode) {
      toast.error(t("system.tenant.validation.tenantCodeRequired"))
      return
    }
    const data: Record<string, unknown> = {
      tenantName: formData.tenantName,
      tenantCode: formData.tenantCode,
      contactName: formData.contactName || undefined,
      contactPhone: formData.contactPhone || undefined,
      status: formData.status,
      remark: formData.remark || undefined,
    }
    if (editingTenant) {
      updateMutation.mutate({ id: editingTenant.id, data })
    } else {
      createMutation.mutate(data)
    }
  }, [formData, editingTenant, createMutation, updateMutation, t])

  const { icon: PageIcon, title: pageTitle } = useCurrentPageMeta()

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title icon={PageIcon}>{pageTitle}</SectionPageLayout.Title>
      <SectionPageLayout.Actions>
        <Button onClick={handleAdd} size="sm">
          <Plus className="mr-1.5 h-4 w-4" />
          {t("system.tenant.add")}
        </Button>
      </SectionPageLayout.Actions>
      <SectionPageLayout.Content>
        <div className="space-y-4">
        <TenantSearch
          searchForm={searchForm}
          setSearchForm={setSearchForm}
          onSearch={handleSearch}
          onReset={handleReset}
        />
        <TenantTable
          items={items}
          total={total}
          isLoading={isLoading}
          queryParams={queryParams}
          setQueryParams={setQueryParams}
          onEdit={handleEdit}
          onDelete={(tnt) => { setDeletingTenant(tnt); setDeleteDialogOpen(true) }}
        />
      </div>

      <TenantDialogs
        formOpen={formOpen}
        setFormOpen={setFormOpen}
        editingTenant={editingTenant}
        formData={formData}
        setFormData={setFormData}
        onSubmit={handleSubmit}
        isPending={createMutation.isPending || updateMutation.isPending}
        deleteDialogOpen={deleteDialogOpen}
        setDeleteDialogOpen={setDeleteDialogOpen}
        deletingTenant={deletingTenant}
        onConfirmDelete={() => deletingTenant && deleteMutation.mutate(deletingTenant.id)}
        deletePending={deleteMutation.isPending}
      />
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
