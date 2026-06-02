"use client"

import { useState, useCallback } from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { sysPostApi } from "@/lib/api"
import { useCurrentPageMeta } from "@/hooks/use-current-page-meta"
import { SectionPageLayout } from "@/components/layout/components/section-page-layout"
import type { SysPost, PostQueryParams } from "@/types/system"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"

// 子组件导入
import { PostSearch } from "./components/post-search"
import { PostTable } from "./components/post-table"
import { PostDialogs, MovePostDialog } from "./components/post-dialogs"

interface PostFormData {
  postCode: string
  postName: string
  sort: number
  status: number
  remark: string
}

const defaultFormData: PostFormData = {
  postCode: "",
  postName: "",
  sort: 0,
  status: 1,
  remark: "",
}

export default function PostManagementPage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  // 查询与状态管理
  const [queryParams, setQueryParams] = useState<PostQueryParams>({
    page: 1,
    pageSize: 10,
  })
  const [searchForm, setSearchForm] = useState({
    postName: "",
    postCode: "",
    status: "",
  })

  // 弹窗状态
  const [formOpen, setFormOpen] = useState(false)
  const [editingPost, setEditingPost] = useState<SysPost | null>(null)
  const [formData, setFormData] = useState<PostFormData>(defaultFormData)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deletingPost, setDeletingPost] = useState<SysPost | null>(null)

  // 岗位移动状态
  const [moveOpen, setMoveOpen] = useState(false)
  const [movingPost, setMovingPost] = useState<SysPost | null>(null)

  // 数据拉取
  const { data: result, isLoading } = useQuery({
    queryKey: ["sys-posts", queryParams, searchForm],
    queryFn: () => {
      const params: Record<string, unknown> = { ...queryParams }
      if (searchForm.postName) params.postName = searchForm.postName
      if (searchForm.postCode) params.postCode = searchForm.postCode
      if (searchForm.status && searchForm.status !== "all") {
        params.status = Number(searchForm.status)
      }
      return sysPostApi.list(params)
    },
  })

  // 获取所有岗位，为移动下拉框提供候选
  const { data: allPostsResult } = useQuery({
    queryKey: ["sys-posts-all-list"],
    queryFn: () => sysPostApi.list({ page: 1, pageSize: 1000 }),
  })

  const items: SysPost[] = result?.items || result?.data?.items || []
  const total = result?.total || result?.data?.total || 0
  const allPosts: SysPost[] = allPostsResult?.items || allPostsResult?.data?.items || []

  // Mutations
  const createMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => sysPostApi.create(data),
    onSuccess: () => {
      toast.success(t("system.post.msg.createSuccess"))
      setFormOpen(false)
      queryClient.invalidateQueries({ queryKey: ["sys-posts"] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.createFail")),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Record<string, unknown> }) =>
      sysPostApi.update(id, data),
    onSuccess: () => {
      toast.success(t("system.post.msg.updateSuccess"))
      setFormOpen(false)
      setEditingPost(null)
      queryClient.invalidateQueries({ queryKey: ["sys-posts"] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.updateFail")),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => sysPostApi.remove(id),
    onSuccess: () => {
      toast.success(t("system.post.msg.deleteSuccess"))
      setDeleteDialogOpen(false)
      queryClient.invalidateQueries({ queryKey: ["sys-posts"] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.deleteFail")),
  })

  const moveMutation = useMutation({
    mutationFn: ({ id, parentId }: { id: number; parentId: number | null }) =>
      sysPostApi.move(id, parentId),
    onSuccess: () => {
      toast.success(t("system.post.msg.moveSuccess"))
      setMoveOpen(false)
      setMovingPost(null)
      queryClient.invalidateQueries({ queryKey: ["sys-posts"] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("system.post.msg.moveFail")),
  })

  // 行动处理器
  const handleSearch = useCallback(() => {
    setQueryParams((p) => ({ ...p, page: 1 }))
  }, [])

  const handleReset = useCallback(() => {
    setSearchForm({ postName: "", postCode: "", status: "" })
    setQueryParams({ page: 1, pageSize: 10 })
  }, [])

  const handleAdd = useCallback(() => {
    setEditingPost(null)
    setFormData(defaultFormData)
    setFormOpen(true)
  }, [])

  const handleEdit = useCallback((post: SysPost) => {
    setEditingPost(post)
    setFormData({
      postCode: post.postCode,
      postName: post.postName,
      sort: post.sort,
      status: post.status,
      remark: post.remark || "",
    })
    setFormOpen(true)
  }, [])

  const handleMove = useCallback((post: SysPost) => {
    setMovingPost(post)
    setMoveOpen(true)
  }, [])

  const handleSubmit = useCallback(() => {
    if (!formData.postCode) {
      toast.error(t("system.post.validation.postCodeRequired"))
      return
    }
    if (!formData.postName) {
      toast.error(t("system.post.validation.postNameRequired"))
      return
    }
    const data: Record<string, unknown> = {
      postCode: formData.postCode,
      postName: formData.postName,
      sort: formData.sort,
      status: formData.status,
      remark: formData.remark || undefined,
    }
    if (editingPost) {
      updateMutation.mutate({ id: editingPost.id, data })
    } else {
      createMutation.mutate(data)
    }
  }, [formData, editingPost, createMutation, updateMutation, t])

  const { icon: PageIcon, title: pageTitle } = useCurrentPageMeta()

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title icon={PageIcon}>{pageTitle}</SectionPageLayout.Title>
      <SectionPageLayout.Actions>
        <Button onClick={handleAdd} size="sm">
          <Plus className="mr-1.5 h-4 w-4" />
          {t("system.post.add")}
        </Button>
      </SectionPageLayout.Actions>
      <SectionPageLayout.Content>
        <div className="space-y-4">
        <PostSearch
          searchForm={searchForm}
          setSearchForm={setSearchForm}
          onSearch={handleSearch}
          onReset={handleReset}
        />
        <PostTable
          items={items}
          total={total}
          isLoading={isLoading}
          queryParams={queryParams}
          setQueryParams={setQueryParams}
          onEdit={handleEdit}
          onDelete={(p) => { setDeletingPost(p); setDeleteDialogOpen(true) }}
          onMove={handleMove}
        />
      </div>

      <PostDialogs
        formOpen={formOpen}
        setFormOpen={setFormOpen}
        editingPost={editingPost}
        formData={formData}
        setFormData={setFormData}
        onSubmit={handleSubmit}
        isPending={createMutation.isPending || updateMutation.isPending}
        deleteDialogOpen={deleteDialogOpen}
        setDeleteDialogOpen={setDeleteDialogOpen}
        deletingPost={deletingPost}
        onConfirmDelete={() => deletingPost && deleteMutation.mutate(deletingPost.id)}
        deletePending={deleteMutation.isPending}
      />

      <MovePostDialog
        open={moveOpen}
        setOpen={setMoveOpen}
        post={movingPost}
        posts={allPosts}
        onConfirm={(parentId) => movingPost && moveMutation.mutate({ id: movingPost.id, parentId })}
        isPending={moveMutation.isPending}
      />
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
