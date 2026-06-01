"use client"

import { useState, useCallback, useMemo } from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { sysMenuApi } from "@/lib/api"
import { useCurrentPageMeta } from "@/hooks/use-current-page-meta"
import { SectionPageLayout } from "@/components/layout/components/section-page-layout"
import type { SysMenu } from "@/types/system"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"

// 子组件导入
import { MenuSearch } from "./components/menu-search"
import { MenuTable } from "./components/menu-table"
import { MenuDialogs } from "./components/menu-dialogs"

interface MenuFormData {
  parentId: number | null
  name: string
  title: string
  type: number
  path: string
  component: string
  permission: string
  icon: string
  sort: number
  visible: number
  status: number
  isFrame: number
}

const defaultFormData: MenuFormData = {
  parentId: null,
  name: "",
  title: "",
  type: 1,
  path: "",
  component: "",
  permission: "",
  icon: "",
  sort: 0,
  visible: 1,
  status: 1,
  isFrame: 0,
}

export default function MenuManagementPage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [searchTitle, setSearchTitle] = useState("")
  const [searchStatus, setSearchStatus] = useState("")

  // 弹窗状态
  const [formOpen, setFormOpen] = useState(false)
  const [editingMenu, setEditingMenu] = useState<SysMenu | null>(null)
  const [formData, setFormData] = useState<MenuFormData>(defaultFormData)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deletingMenu, setDeletingMenu] = useState<SysMenu | null>(null)
  const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set())

  // 数据拉取
  const { data: menuTreeData, isLoading } = useQuery({
    queryKey: ["sys-menu-tree", searchTitle, searchStatus],
    queryFn: () => {
      const params: Record<string, unknown> = {}
      if (searchTitle) params.title = searchTitle
      if (searchStatus && searchStatus !== "all") params.status = Number(searchStatus)
      return sysMenuApi.tree(params)
    },
  })

  const { data: allMenusData } = useQuery({
    queryKey: ["sys-menu-all"],
    queryFn: () => sysMenuApi.list(),
  })

  const menuTree: SysMenu[] = menuTreeData?.data || menuTreeData || []
  const allMenus: SysMenu[] = allMenusData?.data || allMenusData || []
  const parentOptions = allMenus.filter((m: SysMenu) => m.type !== 3)

  // Mutations
  const createMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => sysMenuApi.create(data),
    onSuccess: () => {
      toast.success(t("system.menu.msg.createSuccess"))
      setFormOpen(false)
      queryClient.invalidateQueries({ queryKey: ["sys-menu"] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.createFail")),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Record<string, unknown> }) =>
      sysMenuApi.update(id, data),
    onSuccess: () => {
      toast.success(t("system.menu.msg.updateSuccess"))
      setFormOpen(false)
      setEditingMenu(null)
      queryClient.invalidateQueries({ queryKey: ["sys-menu"] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.updateFail")),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => sysMenuApi.remove(id),
    onSuccess: () => {
      toast.success(t("system.menu.msg.deleteSuccess"))
      setDeleteDialogOpen(false)
      queryClient.invalidateQueries({ queryKey: ["sys-menu"] })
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

  // 默认展开所有一级目录
  useMemo(() => {
    if (menuTree.length > 0 && expandedIds.size === 0) {
      setExpandedIds(new Set(menuTree.map((m) => m.id)))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Only initialize once when tree first loads
  }, [menuTree])

  // 行动处理器
  const handleAdd = useCallback((parentId?: number) => {
    setEditingMenu(null)
    setFormData({ ...defaultFormData, parentId: parentId ?? null })
    setFormOpen(true)
  }, [])

  const handleEdit = useCallback((menu: SysMenu) => {
    setEditingMenu(menu)
    setFormData({
      parentId: menu.parentId ?? null,
      name: menu.name,
      title: menu.title,
      type: menu.type,
      path: menu.path || "",
      component: menu.component || "",
      permission: menu.permission || "",
      icon: menu.icon || "",
      sort: menu.sort,
      visible: menu.visible,
      status: menu.status,
      isFrame: menu.isFrame,
    })
    setFormOpen(true)
  }, [])

  const handleSubmit = useCallback(() => {
    if (!formData.title) {
      toast.error(t("system.menu.validation.titleRequired"))
      return
    }
    if (!formData.name) {
      toast.error(t("system.menu.validation.nameRequired"))
      return
    }
    const data: Record<string, unknown> = {
      parentId: formData.parentId,
      name: formData.name,
      title: formData.title,
      type: formData.type,
      path: formData.path || undefined,
      component: formData.component || undefined,
      permission: formData.permission || undefined,
      icon: formData.icon || undefined,
      sort: formData.sort,
      visible: formData.visible,
      status: formData.status,
      isFrame: formData.isFrame,
    }
    if (editingMenu) {
      updateMutation.mutate({ id: editingMenu.id, data })
    } else {
      createMutation.mutate(data)
    }
  }, [formData, editingMenu, createMutation, updateMutation, t])

  const handleSearch = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["sys-menu-tree"] })
  }, [queryClient])

  const handleReset = useCallback(() => {
    setSearchTitle("")
    setSearchStatus("")
  }, [])

  const { icon: PageIcon, title: pageTitle } = useCurrentPageMeta()

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title icon={PageIcon}>{pageTitle}</SectionPageLayout.Title>
      <SectionPageLayout.Actions>
        <Button onClick={() => handleAdd()} size="sm">
          <Plus className="mr-1.5 h-4 w-4" />
          {t("system.menu.add")}
        </Button>
      </SectionPageLayout.Actions>
      <SectionPageLayout.Content>
        <div className="space-y-4">
      <MenuSearch
        searchTitle={searchTitle}
        setSearchTitle={setSearchTitle}
        searchStatus={searchStatus}
        setSearchStatus={setSearchStatus}
        onSearch={handleSearch}
        onReset={handleReset}
      />
      <MenuTable
        menuTree={menuTree}
        isLoading={isLoading}
        expandedIds={expandedIds}
        toggleExpand={toggleExpand}
        onEdit={handleEdit}
        onAddChild={handleAdd}
        onDelete={(m) => { setDeletingMenu(m); setDeleteDialogOpen(true) }}
      />

      <MenuDialogs
          formOpen={formOpen}
          setFormOpen={setFormOpen}
          editingMenu={editingMenu}
          formData={formData}
          setFormData={setFormData}
          parentOptions={parentOptions}
          onSubmit={handleSubmit}
          isPending={createMutation.isPending || updateMutation.isPending}
          deleteDialogOpen={deleteDialogOpen}
          setDeleteDialogOpen={setDeleteDialogOpen}
          deletingMenu={deletingMenu}
          onConfirmDelete={() => deletingMenu && deleteMutation.mutate(deletingMenu.id)}
          deletePending={deleteMutation.isPending}
        />
        </div>
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
