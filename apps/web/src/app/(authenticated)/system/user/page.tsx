"use client"

import { useState, useCallback } from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { sysUserApi, sysRoleApi, sysDeptApi, sysPostApi } from "@/lib/api"
import { cryptoApi } from "@/api/auth"
import { useCurrentPageMeta } from "@/hooks/use-current-page-meta"
import { SectionPageLayout } from "@/components/layout/components/section-page-layout"
import type { SysUser, SysDept, SysPost, UserQueryParams } from "@/types/system"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"

// 子组件导入
import { SearchBar } from "./components/search-bar"
import { UserTable } from "./components/user-table"
import { UserDialogs, ImportDialog, BatchDeleteDialog } from "./components/user-dialogs"
import { Download, Upload as UploadIcon, Trash2 } from "lucide-react"

interface UserFormData {
  username: string
  password: string
  nickname: string
  email: string
  phone: string
  gender: number
  status: number
  deptId?: number
  postIds: number[]
  avatar?: string
  roleIds: number[]
}

const defaultFormData: UserFormData = {
  username: "",
  password: "",
  nickname: "",
  email: "",
  phone: "",
  gender: 0,
  status: 1,
  postIds: [],
  roleIds: [],
}

export default function UserManagementPage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()

  // 查询与状态管理
  const [queryParams, setQueryParams] = useState<UserQueryParams>({
    page: 1,
    pageSize: 10,
  })
  const [searchForm, setSearchForm] = useState({
    username: "",
    phone: "",
    status: "",
  })

  // 弹窗状态
  const [formOpen, setFormOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<SysUser | null>(null)
  const [formData, setFormData] = useState<UserFormData>(defaultFormData)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deletingUser, setDeletingUser] = useState<SysUser | null>(null)
  const [resetPwdOpen, setResetPwdOpen] = useState(false)
  const [resetPwdUser, setResetPwdUser] = useState<SysUser | null>(null)

  // 批量选择与导入导出状态
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [importOpen, setImportOpen] = useState(false)
  const [batchDeleteOpen, setBatchDeleteOpen] = useState(false)

  // 数据拉取
  const { data: userResult, isLoading } = useQuery({
    queryKey: ["sys-users", queryParams],
    queryFn: () => sysUserApi.list(queryParams as Record<string, unknown>),
  })

  const { data: rolesData } = useQuery({
    queryKey: ["sys-roles-simple"],
    queryFn: () => sysRoleApi.simple(),
  })

  const { data: deptTreeData } = useQuery({
    queryKey: ["sys-dept-tree"],
    queryFn: () => sysDeptApi.tree(),
  })

  const { data: postsData } = useQuery({
    queryKey: ["sys-posts-all"],
    queryFn: () => sysPostApi.list({ page: 1, pageSize: 100 }),
  })

  const users: SysUser[] = userResult?.items || userResult?.data?.items || []
  const total: number = userResult?.total || userResult?.data?.total || 0
  const roles = rolesData?.data || rolesData || []
  const depts: SysDept[] = deptTreeData?.data || deptTreeData || []
  const posts: SysPost[] =
    postsData?.items || postsData?.data?.items || postsData?.data || []

  // Mutations
  const createMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => sysUserApi.create(data),
    onSuccess: () => {
      toast.success(t("system.user.msg.createSuccess"))
      setFormOpen(false)
      queryClient.invalidateQueries({ queryKey: ["sys-users"] })
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || t("system.user.msg.createFail"))
    },
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Record<string, unknown> }) =>
      sysUserApi.update(id, data),
    onSuccess: () => {
      toast.success(t("system.user.msg.updateSuccess"))
      setFormOpen(false)
      setEditingUser(null)
      queryClient.invalidateQueries({ queryKey: ["sys-users"] })
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || t("system.user.msg.updateFail"))
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => sysUserApi.remove(id),
    onSuccess: () => {
      toast.success(t("system.user.msg.deleteSuccess"))
      setDeleteDialogOpen(false)
      setDeletingUser(null)
      queryClient.invalidateQueries({ queryKey: ["sys-users"] })
    },
  })

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: number }) =>
      sysUserApi.changeStatus(id, status),
    onMutate: (variables) => {
      queryClient.cancelQueries({ queryKey: ["sys-users", queryParams] })
      const previousUsers = queryClient.getQueryData(["sys-users", queryParams])
      queryClient.setQueryData(["sys-users", queryParams], (old: any) => {
        if (!old) return old
        const oldItems = old.items || old.data?.items || []
        const newItems = oldItems.map((item: any) =>
          item.id === variables.id ? { ...item, status: variables.status } : item
        )
        if (old.data) {
          return { ...old, data: { ...old.data, items: newItems } }
        }
        return { ...old, items: newItems }
      })
      return { previousUsers }
    },
    onError: (err: any, _variables, context) => {
      if (context?.previousUsers) {
        queryClient.setQueryData(["sys-users", queryParams], context.previousUsers)
      }
      toast.error(err?.response?.data?.message || t("common.updateFail"))
    },
    onSuccess: () => {
      toast.success(t("system.user.msg.statusSuccess"))
    },
  })

  const resetPwdMutation = useMutation({
    mutationFn: async (id: number) => {
      let password = "123456"
      try {
        const cfg = (await cryptoApi.config()) as {
          enabled?: boolean;
          publicKey?: string;
        }
        if (cfg?.enabled && cfg.publicKey) {
          const { default: JSEncrypt } = await import("jsencrypt")
          const encryptor = new JSEncrypt()
          const pemPublicKey = `-----BEGIN PUBLIC KEY-----\n${cfg.publicKey.replace(/(.{64})/g, "$1\n")}\n-----END PUBLIC KEY-----`
          encryptor.setPublicKey(pemPublicKey)
          const encrypted = encryptor.encrypt(password)
          if (encrypted) {
            password = encrypted
          }
        }
      } catch (cryptoErr) {
        console.error("Failed to encrypt reset password:", cryptoErr)
      }
      return sysUserApi.resetPassword(id, password)
    },
    onSuccess: () => {
      toast.success(t("system.user.msg.resetPwdSuccess"))
      setResetPwdOpen(false)
      setResetPwdUser(null)
    },
  })

  // 新增对齐后端的 Mutations
  const batchDeleteMutation = useMutation({
    mutationFn: (ids: number[]) => sysUserApi.batchRemove(ids),
    onSuccess: () => {
      toast.success(t("批量删除成功"))
      setBatchDeleteOpen(false)
      setSelectedIds([])
      queryClient.invalidateQueries({ queryKey: ["sys-users"] })
    },
  })

  const importMutation = useMutation({
    mutationFn: (file: File) => sysUserApi.importUsers(file),
    onSuccess: () => {
      toast.success(t("数据导入成功"))
      setImportOpen(false)
      queryClient.invalidateQueries({ queryKey: ["sys-users"] })
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || t("导入失败"))
    },
  })

  const approveMutation = useMutation({
    mutationFn: (id: number) => sysUserApi.approve(id),
    onSuccess: () => {
      toast.success(t("审核已通过"))
      queryClient.invalidateQueries({ queryKey: ["sys-users"] })
    },
  })

  const rejectMutation = useMutation({
    mutationFn: (id: number) => sysUserApi.reject(id),
    onSuccess: () => {
      toast.success(t("审核已拒绝"))
      queryClient.invalidateQueries({ queryKey: ["sys-users"] })
    },
  })

  const quitStatusMutation = useMutation({
    mutationFn: ({ id, isQuit }: { id: number; isQuit: number }) =>
      sysUserApi.changeQuitStatus(id, isQuit),
    onMutate: (variables) => {
      queryClient.cancelQueries({ queryKey: ["sys-users", queryParams] })
      const previousUsers = queryClient.getQueryData(["sys-users", queryParams])
      queryClient.setQueryData(["sys-users", queryParams], (old: any) => {
        if (!old) return old
        const oldItems = old.items || old.data?.items || []
        const newItems = oldItems.map((item: any) =>
          item.id === variables.id ? { ...item, isQuit: variables.isQuit } : item
        )
        if (old.data) {
          return { ...old, data: { ...old.data, items: newItems } }
        }
        return { ...old, items: newItems }
      })
      return { previousUsers }
    },
    onError: (err: any, _variables, context) => {
      if (context?.previousUsers) {
        queryClient.setQueryData(["sys-users", queryParams], context.previousUsers)
      }
      toast.error(err?.response?.data?.message || t("common.updateFail"))
    },
    onSuccess: () => {
      toast.success(t("在离职状态已更新"))
    },
  })

  // 行动处理器
  const handleSearch = useCallback(() => {
    setQueryParams((prev) => ({
      ...prev,
      page: 1,
      username: searchForm.username || undefined,
      phone: searchForm.phone || undefined,
      status: searchForm.status && searchForm.status !== "all" ? Number(searchForm.status) : undefined,
    }))
  }, [searchForm])

  const handleReset = useCallback(() => {
    setSearchForm({ username: "", phone: "", status: "" })
    setQueryParams({ page: 1, pageSize: 10 })
  }, [])

  const handleAdd = useCallback(() => {
    setEditingUser(null)
    setFormData(defaultFormData)
    setFormOpen(true)
  }, [])

  const handleEdit = useCallback(async (user: SysUser) => {
    try {
      const detail = await sysUserApi.get(user.id)
      const userData = detail.data || detail
      setEditingUser(userData)
      setFormData({
        username: userData.username || "",
        password: "",
        nickname: userData.nickname || "",
        email: userData.email || "",
        phone: userData.phone || "",
        gender: userData.gender || 0,
        status: userData.status ?? 1,
        deptId: userData.deptId,
        postIds: userData.postIds || [],
        avatar: userData.avatar || undefined,
        roleIds: userData.roles?.map((r: any) => r.id) || userData.roleIds || [],
      })
      setFormOpen(true)
    } catch {
      toast.error(t("system.user.msg.fetchDetailFail"))
    }
  }, [t])

  const handleSubmit = useCallback(async () => {
    if (!formData.username) return toast.error(t("system.user.validation.usernameRequired"))
    if (!editingUser && !formData.password) return toast.error(t("system.user.validation.passwordRequired"))

    const submitData: Record<string, unknown> = {
      username: formData.username,
      nickname: formData.nickname || undefined,
      email: formData.email || undefined,
      phone: formData.phone || undefined,
      gender: formData.gender,
      status: formData.status,
      deptId: formData.deptId,
      postIds: formData.postIds,
      avatar: formData.avatar || undefined,
      roleIds: formData.roleIds,
    }

    if (formData.password) {
      let finalPassword = formData.password
      try {
        const cfg = (await cryptoApi.config()) as {
          enabled?: boolean;
          publicKey?: string;
        }
        if (cfg?.enabled && cfg.publicKey) {
          const { default: JSEncrypt } = await import("jsencrypt")
          const encryptor = new JSEncrypt()
          const pemPublicKey = `-----BEGIN PUBLIC KEY-----\n${cfg.publicKey.replace(/(.{64})/g, "$1\n")}\n-----END PUBLIC KEY-----`
          encryptor.setPublicKey(pemPublicKey)
          const encrypted = encryptor.encrypt(formData.password)
          if (encrypted) {
            finalPassword = encrypted
          }
        }
      } catch (cryptoErr) {
        console.error("Failed to encrypt user password:", cryptoErr)
      }
      submitData.password = finalPassword
    }

    if (editingUser) {
      updateMutation.mutate({ id: editingUser.id, data: submitData })
    } else {
      createMutation.mutate(submitData)
    }
  }, [formData, editingUser, createMutation, updateMutation, t])

  // 新增 CSV 导入导出下载模板处理器
  const handleExport = useCallback(async () => {
    try {
      const res = await sysUserApi.exportUsers(queryParams as Record<string, unknown>)
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const link = document.createElement("a")
      link.href = url
      link.setAttribute("download", `user_export_${Date.now()}.csv`)
      document.body.appendChild(link)
      link.click()
      link.remove()
      toast.success(t("导出成功"))
    } catch (err: any) {
      toast.error(err?.message || t("导出失败"))
    }
  }, [queryParams, t])

  const handleDownloadTemplate = useCallback(async () => {
    try {
      const res = await sysUserApi.getTemplate()
      const url = window.URL.createObjectURL(new Blob([res.data]))
      const link = document.createElement("a")
      link.href = url
      link.setAttribute("download", "user_import_template.csv")
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (err: any) {
      toast.error(err?.message || t("下载模板失败"))
    }
  }, [t])

  const { icon: PageIcon, title: pageTitle } = useCurrentPageMeta()

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title icon={PageIcon}>{pageTitle}</SectionPageLayout.Title>
      <SectionPageLayout.Actions>
        <div className="flex items-center gap-2">
          {selectedIds.length > 0 && (
            <Button
              variant="destructive"
              onClick={() => setBatchDeleteOpen(true)}
              size="sm"
            >
              <Trash2 className="mr-1.5 h-4 w-4" />
              {t("批量删除")} ({selectedIds.length})
            </Button>
          )}
          <Button onClick={() => setImportOpen(true)} variant="outline" size="sm">
            <UploadIcon className="mr-1.5 h-4 w-4" />
            {t("导入")}
          </Button>
          <Button onClick={handleExport} variant="outline" size="sm">
            <Download className="mr-1.5 h-4 w-4" />
            {t("导出")}
          </Button>
          <Button onClick={handleAdd} size="sm">
            <Plus className="mr-1.5 h-4 w-4" />
            {t("system.user.add")}
          </Button>
        </div>
      </SectionPageLayout.Actions>
      <SectionPageLayout.Content>
        <div className="space-y-4">
          <SearchBar
            searchForm={searchForm}
            setSearchForm={setSearchForm}
            onSearch={handleSearch}
            onReset={handleReset}
          />
          <UserTable
            users={users}
            total={total}
            isLoading={isLoading}
            queryParams={queryParams}
            setQueryParams={setQueryParams}
            onEdit={handleEdit}
            onResetPwd={(u) => { setResetPwdUser(u); setResetPwdOpen(true) }}
            onDelete={(u) => { setDeletingUser(u); setDeleteDialogOpen(true) }}
            onStatusChange={(id, s) => statusMutation.mutate({ id, status: s })}
            selectedIds={selectedIds}
            onSelectedIdsChange={setSelectedIds}
            onApprove={(u) => approveMutation.mutate(u.id)}
            onReject={(u) => rejectMutation.mutate(u.id)}
            onQuitChange={(id, isQuit) => quitStatusMutation.mutate({ id, isQuit })}
          />
        </div>

        <UserDialogs
          formOpen={formOpen}
          setFormOpen={setFormOpen}
          editingUser={editingUser}
          formData={formData}
          setFormData={setFormData}
          roles={roles}
          depts={depts}
          posts={posts}
          onSubmit={handleSubmit}
          isPending={createMutation.isPending || updateMutation.isPending}
          deleteDialogOpen={deleteDialogOpen}
          setDeleteDialogOpen={setDeleteDialogOpen}
          deletingUser={deletingUser}
          onConfirmDelete={() => deletingUser && deleteMutation.mutate(deletingUser.id)}
          deletePending={deleteMutation.isPending}
          resetPwdOpen={resetPwdOpen}
          setResetPwdOpen={setResetPwdOpen}
          resetPwdUser={resetPwdUser}
          onConfirmResetPwd={() => resetPwdUser && resetPwdMutation.mutate(resetPwdUser.id)}
          resetPwdPending={resetPwdMutation.isPending}
        />

        <ImportDialog
          open={importOpen}
          setOpen={setImportOpen}
          onConfirm={(file) => importMutation.mutate(file)}
          isPending={importMutation.isPending}
          onDownloadTemplate={handleDownloadTemplate}
        />

        <BatchDeleteDialog
          open={batchDeleteOpen}
          setOpen={setBatchDeleteOpen}
          selectedCount={selectedIds.length}
          onConfirm={() => batchDeleteMutation.mutate(selectedIds)}
          isPending={batchDeleteMutation.isPending}
        />
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
