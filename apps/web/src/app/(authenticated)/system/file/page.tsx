"use client"

import { useState, useCallback, useRef } from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { sysFileApi, sysFileGroupApi } from "@/lib/api"
import { useCurrentPageMeta } from "@/hooks/use-current-page-meta"
import { SectionPageLayout } from "@/components/layout/components/section-page-layout"
import type { SysFile } from "@/types/system"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Upload,
  Plus,
  Edit,
  Trash2,
  FolderOpen,
  Folder,
  Search,
  RotateCcw,
  Loader2,
} from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { FileTable } from "./components/file-table"

export default function FileManagementPage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const fileInputRef = useRef<HTMLInputElement>(null)

  // 状态管理
  const [selectedGroupId, setSelectedGroupId] = useState<number | undefined>(undefined)
  const [mediaType, setMediaType] = useState<string>("all")
  const [queryParams, setQueryParams] = useState({
    page: 1,
    pageSize: 10,
  })
  const [searchName, setSearchName] = useState("")
  const [activeSearchName, setActiveSearchName] = useState("")

  // 分组弹窗
  const [groupFormOpen, setGroupFormOpen] = useState(false)
  const [editingGroup, setEditingGroup] = useState<any>(null)
  const [groupName, setGroupName] = useState("")
  const [groupSort, setGroupSort] = useState(0)
  const [deleteGroupOpen, setDeleteGroupOpen] = useState(false)
  const [deletingGroup, setDeletingGroup] = useState<any>(null)

  // 文件删除弹窗
  const [deleteFileOpen, setDeleteFileOpen] = useState(false)
  const [deletingFile, setDeletingFile] = useState<SysFile | null>(null)

  // 批量选择与新交互状态
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [renameOpen, setRenameOpen] = useState(false)
  const [renamingFile, setRenamingFile] = useState<SysFile | null>(null)
  const [newName, setNewName] = useState("")
  const [moveGroupOpen, setMoveGroupOpen] = useState(false)
  const [targetGroupId, setTargetGroupId] = useState<string>("")
  const [previewOpen, setPreviewOpen] = useState(false)
  const [previewFile, setPreviewFile] = useState<SysFile | null>(null)
  const [previewContent, setPreviewContent] = useState("")
  const [previewLoading, setPreviewLoading] = useState(false)

  // 上传 Loading 状态
  const [uploading, setUploading] = useState(false)

  // 1. 获取分组列表
  const { data: groupsData } = useQuery({
    queryKey: ["sys-file-groups"],
    queryFn: () => sysFileGroupApi.list(),
  })
  const groups = Array.isArray(groupsData) ? groupsData : groupsData?.data || []

  // 2. 获取文件分页列表
  const { data: filesResult, isLoading: filesLoading } = useQuery({
    queryKey: ["sys-files", queryParams, selectedGroupId, activeSearchName, mediaType],
    queryFn: () => {
      const params: Record<string, unknown> = { ...queryParams }
      if (selectedGroupId !== undefined) {
        params.groupId = selectedGroupId
      }
      if (activeSearchName) {
        params.originalName = activeSearchName
      }
      if (mediaType && mediaType !== "all") {
        params.fileType = mediaType
      }
      return sysFileApi.list(params)
    },
  })

  const files: SysFile[] = filesResult?.items || filesResult?.data?.items || []
  const total = filesResult?.total || filesResult?.data?.total || 0

  // 3. Mutations
  const createGroupMutation = useMutation({
    mutationFn: (data: any) => sysFileGroupApi.create(data),
    onSuccess: () => {
      toast.success(t("system.file.msg.groupCreateSuccess"))
      setGroupFormOpen(false)
      queryClient.invalidateQueries({ queryKey: ["sys-file-groups"] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.createFail")),
  })

  const updateGroupMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) =>
      sysFileGroupApi.update(id, data),
    onSuccess: () => {
      toast.success(t("system.file.msg.groupUpdateSuccess"))
      setGroupFormOpen(false)
      setEditingGroup(null)
      queryClient.invalidateQueries({ queryKey: ["sys-file-groups"] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.updateFail")),
  })

  const deleteGroupMutation = useMutation({
    mutationFn: (id: number) => sysFileGroupApi.remove(id),
    onSuccess: () => {
      toast.success(t("system.file.msg.groupDeleteSuccess"))
      setDeleteGroupOpen(false)
      if (selectedGroupId === deletingGroup?.id) {
        setSelectedGroupId(undefined)
      }
      queryClient.invalidateQueries({ queryKey: ["sys-file-groups"] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.deleteFail")),
  })

  const deleteFileMutation = useMutation({
    mutationFn: (id: number) => sysFileApi.remove(id),
    onSuccess: () => {
      toast.success(t("system.file.msg.deleteSuccess"))
      setDeleteFileOpen(false)
      queryClient.invalidateQueries({ queryKey: ["sys-files"] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("system.file.msg.deleteFail")),
  })

  const renameFileMutation = useMutation({
    mutationFn: ({ id, name }: { id: number; name: string }) =>
      sysFileApi.rename(id, name),
    onSuccess: () => {
      toast.success(t("system.file.msg.renameSuccess"))
      setRenameOpen(false)
      setRenamingFile(null)
      queryClient.invalidateQueries({ queryKey: ["sys-files"] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("system.file.msg.renameFail")),
  })

  const moveFilesMutation = useMutation({
    mutationFn: ({ fileIds, groupId }: { fileIds: number[]; groupId: number }) =>
      sysFileApi.move(fileIds, groupId),
    onSuccess: () => {
      toast.success(t("system.file.msg.archiveSuccess"))
      setMoveGroupOpen(false)
      setSelectedIds([])
      queryClient.invalidateQueries({ queryKey: ["sys-files"] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("system.file.msg.archiveFail")),
  })

  // 行动处理器
  const handleSearch = useCallback(() => {
    setActiveSearchName(searchName)
    setQueryParams((p) => ({ ...p, page: 1 }))
  }, [searchName])

  const handleReset = useCallback(() => {
    setSearchName("")
    setActiveSearchName("")
    setQueryParams({ page: 1, pageSize: 10 })
  }, [])

  // 上传文件逻辑
  const handleUploadClick = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (!files || files.length === 0) return

    setUploading(true)
    try {
      await sysFileApi.upload(files[0], selectedGroupId)
      toast.success(t("system.file.msg.uploadSuccess"))
      queryClient.invalidateQueries({ queryKey: ["sys-files"] })
    } catch (err: any) {
      toast.error(err?.response?.data?.message || t("system.file.msg.uploadFail"))
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ""
    }
  }

  // 分组提交
  const handleGroupSubmit = () => {
    if (!groupName) {
      toast.error(t("system.file.msg.groupNameRequired"))
      return
    }
    const data = { name: groupName, sort: groupSort }
    if (editingGroup) {
      updateGroupMutation.mutate({ id: editingGroup.id, data })
    } else {
      createGroupMutation.mutate(data)
    }
  }

  const handleCopyLink = (url: string) => {
    navigator.clipboard.writeText(url)
    toast.success(t("system.file.msg.copyLinkSuccess"))
  }

  // 触发重命名
  const handleRenameClick = (file: SysFile) => {
    setRenamingFile(file)
    setNewName(file.originalName || file.fileName)
    setRenameOpen(true)
  }

  const handleRenameSubmit = () => {
    if (!newName) return toast.error(t("system.file.placeholder.inputNewName"))
    if (renamingFile) {
      renameFileMutation.mutate({ id: renamingFile.id, name: newName })
    }
  }

  // 触发预览
  const handlePreviewClick = async (file: SysFile) => {
    setPreviewFile(file)
    setPreviewOpen(true)
    setPreviewLoading(true)
    setPreviewContent("")
    try {
      const text = await sysFileApi.readText(file.id)
      setPreviewContent(typeof text === "string" ? text : JSON.stringify(text, null, 2))
    } catch {
      toast.error(t("system.file.msg.readTextFail"))
      setPreviewOpen(false)
    } finally {
      setPreviewLoading(false)
    }
  }

  const handleMoveConfirm = () => {
    if (!targetGroupId) return toast.error(t("system.file.msg.selectTargetGroup"))
    moveFilesMutation.mutate({
      fileIds: selectedIds,
      groupId: Number(targetGroupId),
    })
  }

  const { icon: PageIcon, title: pageTitle } = useCurrentPageMeta()

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title icon={PageIcon}>{pageTitle}</SectionPageLayout.Title>
      <SectionPageLayout.Actions>
        <div className="flex items-center gap-2">
          {selectedIds.length > 0 && (
            <Button
              onClick={() => {
                setTargetGroupId("")
                setMoveGroupOpen(true)
              }}
              variant="outline"
              size="sm"
            >
              <FolderOpen className="mr-1.5 h-4 w-4 text-primary" />
              {t("system.file.actions.batchMove")} ({selectedIds.length})
            </Button>
          )}
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileChange}
            className="hidden"
          />
          <Button onClick={handleUploadClick} disabled={uploading} size="sm">
            {uploading ? (
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
            ) : (
              <Upload className="mr-1.5 h-4 w-4" />
            )}
            {t("system.file.upload")}
          </Button>
        </div>
      </SectionPageLayout.Actions>
      <SectionPageLayout.Content>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-start h-[calc(100vh-180px)]">
          {/* 左侧：文件分组 */}
          <div className="bg-card border rounded-lg p-4 flex flex-col h-full col-span-1">
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-semibold flex items-center gap-1.5">
                <FolderOpen className="h-4 w-4 text-primary" />
                {t("system.file.fileGroup")}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => {
                  setEditingGroup(null)
                  setGroupName("")
                  setGroupSort(0)
                  setGroupFormOpen(true)
                }}
              >
                <Plus className="h-4 w-4" />
              </Button>
            </div>

            <ScrollArea className="flex-1 pr-2">
              <div className="space-y-1">
                <button
                  onClick={() => {
                    setSelectedGroupId(undefined)
                    setQueryParams((p) => ({ ...p, page: 1 }))
                  }}
                  className={`w-full flex items-center gap-2 px-3 py-2 text-sm rounded-md text-left transition-colors ${
                    selectedGroupId === undefined
                      ? "bg-primary/10 text-primary font-medium"
                      : "hover:bg-muted text-muted-foreground"
                  }`}
                >
                  <Folder className="h-4 w-4" />
                  {t("system.file.allFiles")}
                </button>

                {groups.map((g: any) => (
                  <div
                    key={g.id}
                    className={`group flex items-center justify-between rounded-md transition-colors ${
                      selectedGroupId === g.id
                        ? "bg-primary/10 text-primary font-medium"
                        : "hover:bg-muted text-muted-foreground"
                    }`}
                  >
                    <button
                      onClick={() => {
                        setSelectedGroupId(g.id)
                        setQueryParams((p) => ({ ...p, page: 1 }))
                      }}
                      className="flex-1 flex items-center gap-2 px-3 py-2 text-sm text-left truncate"
                    >
                      <Folder className="h-4 w-4 shrink-0" />
                      <span className="truncate">{g.name}</span>
                    </button>
                    <div className="opacity-0 group-hover:opacity-100 flex items-center pr-2 shrink-0 gap-0.5">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-muted-foreground hover:text-primary"
                        onClick={(e) => {
                          e.stopPropagation()
                          setEditingGroup(g)
                          setGroupName(g.name)
                          setGroupSort(g.sort)
                          setGroupFormOpen(true)
                        }}
                      >
                        <Edit className="h-3 w-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 text-muted-foreground hover:text-destructive"
                        onClick={(e) => {
                          e.stopPropagation()
                          setDeletingGroup(g)
                          setDeleteGroupOpen(true)
                        }}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </div>

          {/* 右侧：文件列表 */}
          <div className="flex flex-col h-full col-span-3 space-y-4">
            {/* 搜索栏 */}
            <div className="bg-card flex items-center gap-4 rounded-lg border p-4">
              <div className="flex flex-1 items-center gap-2">
                <span className="text-sm font-medium shrink-0">{t("system.file.fields.originalName")}:</span>
                <Input
                  placeholder={t("system.file.placeholder.searchOriginalName")}
                  value={searchName}
                  onChange={(e) => setSearchName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                  className="h-9 max-w-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <Button size="sm" onClick={handleSearch} className="h-9">
                  <Search className="mr-1 h-3.5 w-3.5" />
                  {t("common.actions.search")}
                </Button>
                <Button size="sm" variant="outline" onClick={handleReset} className="h-9">
                  <RotateCcw className="mr-1 h-3.5 w-3.5" />
                  {t("common.actions.reset")}
                </Button>
              </div>
            </div>

            {/* 大类检索 Tabs 选项卡 */}
            <div className="flex border-b border-muted">
              {[
                { label: t("system.file.mediaType.all"), value: "all" },
                { label: t("system.file.mediaType.image"), value: "image" },
                { label: t("system.file.mediaType.video"), value: "video" },
                { label: t("system.file.mediaType.audio"), value: "audio" },
                { label: t("system.file.mediaType.document"), value: "document" },
                { label: t("system.file.mediaType.archive"), value: "archive" },
              ].map((tab) => (
                <button
                  key={tab.value}
                  onClick={() => {
                    setMediaType(tab.value)
                    setQueryParams((p) => ({ ...p, page: 1 }))
                  }}
                  className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors -mb-[1px] ${
                    mediaType === tab.value
                      ? "border-primary text-primary font-semibold"
                      : "border-transparent text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* 文件表格 */}
            <FileTable
              files={files}
              total={total}
              isLoading={filesLoading}
              queryParams={queryParams}
              setQueryParams={setQueryParams}
              onDelete={(file) => {
                setDeletingFile(file)
                setDeleteFileOpen(true)
              }}
              onCopyLink={handleCopyLink}
              onRename={handleRenameClick}
              onPreview={handlePreviewClick}
              selectedIds={selectedIds}
              onSelectedIdsChange={setSelectedIds}
            />
          </div>
        </div>

        {/* 分组创建/编辑 Dialog */}
        <Dialog open={groupFormOpen} onOpenChange={setGroupFormOpen}>
          <DialogContent className="sm:max-w-[400px]">
            <DialogHeader>
              <DialogTitle>
                {editingGroup ? t("system.file.editGroup") : t("system.file.createGroup")}
              </DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-1.5">
                <Label htmlFor="group-name">{t("system.file.fields.groupName")} <span className="text-destructive">*</span></Label>
                <Input
                  id="group-name"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder={t("system.file.placeholder.groupNameExample")}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="group-sort">{t("system.file.fields.sort")}</Label>
                <Input
                  id="group-sort"
                  type="number"
                  value={groupSort}
                  onChange={(e) => setGroupSort(Number(e.target.value) || 0)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setGroupFormOpen(false)}>
                {t("common.actions.cancel")}
              </Button>
              <Button
                onClick={handleGroupSubmit}
                disabled={createGroupMutation.isPending || updateGroupMutation.isPending}
              >
                {createGroupMutation.isPending || updateGroupMutation.isPending
                  ? t("common.saving")
                  : t("common.actions.save")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* 重命名 Dialog */}
        <Dialog open={renameOpen} onOpenChange={setRenameOpen}>
          <DialogContent className="sm:max-w-[400px]">
            <DialogHeader>
              <DialogTitle>{t("system.file.actions.renameFile")}</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-1.5">
                <Label htmlFor="file-rename">{t("system.file.fields.fileName")} <span className="text-destructive">*</span></Label>
                <Input
                  id="file-rename"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setRenameOpen(false)}>
                {t("common.actions.cancel")}
              </Button>
              <Button onClick={handleRenameSubmit} disabled={renameFileMutation.isPending}>
                {renameFileMutation.isPending ? t("common.saving") : t("common.actions.save")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* 批量移动到分组 Dialog */}
        <Dialog open={moveGroupOpen} onOpenChange={setMoveGroupOpen}>
          <DialogContent className="sm:max-w-[400px]">
            <DialogHeader>
              <DialogTitle>{t("system.file.actions.moveFileGroup")}</DialogTitle>
              <DialogDescription>
                {t("system.file.prompt.archiveConfirm", { count: selectedIds.length })}
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <Label className="mb-1.5 block">{t("system.file.fields.targetGroup")}</Label>
              <Select value={targetGroupId} onValueChange={(val) => setTargetGroupId(val ?? "")}>
                <SelectTrigger>
                  <SelectValue placeholder={t("system.file.placeholder.selectTargetGroup")} />
                </SelectTrigger>
                <SelectContent>
                  {groups.map((g: any) => (
                    <SelectItem key={g.id} value={String(g.id)}>
                      {g.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setMoveGroupOpen(false)}>
                {t("common.actions.cancel")}
              </Button>
              <Button onClick={handleMoveConfirm} disabled={moveFilesMutation.isPending}>
                {moveFilesMutation.isPending ? t("common.saving") : t("common.actions.confirm")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* 在线文件预览 Dialog */}
        <Dialog open={previewOpen} onOpenChange={setPreviewOpen}>
          <DialogContent className="sm:max-w-[640px] max-h-[80vh] flex flex-col">
            <DialogHeader>
              <DialogTitle className="truncate">
                {t("system.file.actions.textPreview")} - {previewFile?.originalName || previewFile?.fileName}
              </DialogTitle>
            </DialogHeader>
            <div className="flex-1 overflow-auto bg-muted rounded-md p-4 mt-2">
              {previewLoading ? (
                <div className="flex items-center justify-center h-32">
                  <Loader2 className="h-6 w-6 animate-spin text-primary" />
                </div>
              ) : (
                <pre className="text-xs font-mono whitespace-pre-wrap leading-relaxed max-w-full overflow-x-auto text-foreground select-text">
                  {previewContent || t("system.file.msg.emptyContent")}
                </pre>
              )}
            </div>
            <DialogFooter className="mt-4">
              <Button onClick={() => setPreviewOpen(false)}>{t("common.actions.close")}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* 分组删除确认 AlertDialog */}
        <AlertDialog open={deleteGroupOpen} onOpenChange={setDeleteGroupOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("common.confirmDeleteTitle")}</AlertDialogTitle>
              <AlertDialogDescription>
                {t("system.file.msg.deleteGroupConfirm", { name: deletingGroup?.name })}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("common.actions.cancel")}</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive hover:bg-destructive/90"
                onClick={() => deletingGroup && deleteGroupMutation.mutate(deletingGroup.id)}
                disabled={deleteGroupMutation.isPending}
              >
                {deleteGroupMutation.isPending ? t("common.deleting") : t("common.confirmDeleteTitle")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* 文件删除确认 AlertDialog */}
        <AlertDialog open={deleteFileOpen} onOpenChange={setDeleteFileOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("common.confirmDeleteTitle")}</AlertDialogTitle>
              <AlertDialogDescription>
                {t("system.file.msg.deleteFileConfirm", { name: deletingFile?.originalName || deletingFile?.fileName })}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t("common.actions.cancel")}</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive hover:bg-destructive/90"
                onClick={() => deletingFile && deleteFileMutation.mutate(deletingFile.id)}
                disabled={deleteFileMutation.isPending}
              >
                {deleteFileMutation.isPending ? t("common.deleting") : t("common.confirmDeleteTitle")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
