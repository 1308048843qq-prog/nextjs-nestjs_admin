"use client"

import { useRef, useState } from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { projectCommentApi, projectAttachmentApi } from "@/lib/api"
import { sysFileApi } from "@/lib/api"
import { useAuthStore } from "@/stores/auth-store"
import { usePermissions } from "@/hooks/use-permissions"
import { Button, buttonVariants } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import {
  Send,
  Edit,
  Trash2,
  X,
  Paperclip,
  Upload,
  Download,
  FileText,
  MessageSquare,
} from "lucide-react"
import type { ProjectTask, ProjectTaskComment, ProjectAttachment } from "@/types/project"

interface TaskDetailDialogProps {
  task: ProjectTask | null
  projectId: number
  open: boolean
  onOpenChange: (open: boolean) => void
}

function formatSize(size?: string | null) {
  const n = Number(size ?? 0)
  if (!n) return "-"
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / 1024 / 1024).toFixed(1)} MB`
}

export function TaskDetailDialog({ task, projectId, open, onOpenChange }: TaskDetailDialogProps) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const currentUser = useAuthStore((s) => s.auth.user)
  const { hasPermission } = usePermissions()
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [content, setContent] = useState("")
  const [editingId, setEditingId] = useState<number | null>(null)
  const [uploading, setUploading] = useState(false)

  const taskId = task?.id ?? 0
  const canComment = hasPermission("project:comment:add")
  const canAttach = hasPermission("project:attachment:add")

  const { data: comments = [] } = useQuery<ProjectTaskComment[]>({
    queryKey: ["task-comments", taskId],
    queryFn: () => projectCommentApi.list(taskId).then((r) => r.items ?? r),
    enabled: open && taskId > 0,
  })

  const { data: attachments = [] } = useQuery<ProjectAttachment[]>({
    queryKey: ["task-attachments", taskId],
    queryFn: () => projectAttachmentApi.list({ taskId }),
    enabled: open && taskId > 0,
  })

  const invalidateComments = () =>
    queryClient.invalidateQueries({ queryKey: ["task-comments", taskId] })
  const invalidateAttachments = () =>
    queryClient.invalidateQueries({ queryKey: ["task-attachments", taskId] })

  const resetCommentInput = () => {
    setContent("")
    setEditingId(null)
  }

  const commentMutation = useMutation({
    mutationFn: () =>
      editingId
        ? projectCommentApi.update(editingId, { content: content.trim() })
        : projectCommentApi.create({ taskId, content: content.trim() }),
    onSuccess: () => {
      toast.success(editingId ? t("project.msg.updateSuccess") : t("project.comment.added"))
      resetCommentInput()
      invalidateComments()
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.actionFail")),
  })

  const removeCommentMutation = useMutation({
    mutationFn: (id: number) => projectCommentApi.remove(id),
    onSuccess: () => {
      toast.success(t("common.deleteSuccess"))
      invalidateComments()
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.deleteFail")),
  })

  const removeAttachmentMutation = useMutation({
    mutationFn: (id: number) => projectAttachmentApi.remove(id),
    onSuccess: () => {
      toast.success(t("common.deleteSuccess"))
      invalidateAttachments()
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.deleteFail")),
  })

  const handleSubmitComment = () => {
    if (!content.trim()) {
      toast.error(t("project.comment.contentRequired"))
      return
    }
    commentMutation.mutate()
  }

  const handleEditComment = (c: ProjectTaskComment) => {
    setEditingId(c.id)
    setContent(c.content)
  }

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const uploaded: any = await sysFileApi.upload(file)
      await projectAttachmentApi.create({ projectId, taskId, fileId: uploaded.id })
      toast.success(t("project.attachment.uploaded"))
      invalidateAttachments()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || t("project.attachment.uploadFail"))
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ""
    }
  }

  const canModifyComment = (c: ProjectTaskComment) =>
    currentUser?.id === c.createBy || hasPermission("project:comment:edit")

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) resetCommentInput(); onOpenChange(o) }}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="truncate">{task?.title}</DialogTitle>
          <DialogDescription>{t("project.task.detailDesc")}</DialogDescription>
        </DialogHeader>

        <Tabs defaultValue="comments">
          <TabsList>
            <TabsTrigger value="comments">
              <MessageSquare className="mr-1.5 h-4 w-4" />
              {t("project.comment.title")} ({comments.length})
            </TabsTrigger>
            <TabsTrigger value="attachments">
              <Paperclip className="mr-1.5 h-4 w-4" />
              {t("project.attachment.title")} ({attachments.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="comments" className="pt-3">
            <div className="max-h-72 space-y-3 overflow-y-auto pr-1">
              {comments.length ? (
                comments.map((c) => (
                  <div key={c.id} className="rounded-md border p-3">
                    <div className="mb-1 flex items-center justify-between">
                      <span className="text-sm font-medium">{c.authorName || `#${c.createBy}`}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-muted-foreground">
                          {new Date(c.createdAt).toLocaleString("zh-CN")}
                        </span>
                        {canModifyComment(c) && (
                          <>
                            <Button variant="ghost" size="icon" className="h-6 w-6"
                              onClick={() => handleEditComment(c)}>
                              <Edit className="h-3 w-3" />
                            </Button>
                            <Button variant="ghost" size="icon" className="text-destructive h-6 w-6"
                              onClick={() => removeCommentMutation.mutate(c.id)}>
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </>
                        )}
                      </div>
                    </div>
                    <p className="whitespace-pre-wrap text-sm text-muted-foreground">{c.content}</p>
                  </div>
                ))
              ) : (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  {t("project.comment.empty")}
                </div>
              )}
            </div>

            {canComment && (
              <div className="mt-3 space-y-2">
                {editingId && (
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Edit className="h-3 w-3" />
                    {t("project.comment.editing")}
                    <Button variant="ghost" size="icon" className="h-5 w-5" onClick={resetCommentInput}>
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                )}
                <Textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  rows={2}
                  placeholder={t("project.comment.placeholder")}
                />
                <div className="flex justify-end">
                  <Button size="sm" onClick={handleSubmitComment} disabled={commentMutation.isPending}>
                    <Send className="mr-1.5 h-4 w-4" />
                    {editingId ? t("common.actions.confirm") : t("project.comment.send")}
                  </Button>
                </div>
              </div>
            )}
          </TabsContent>

          <TabsContent value="attachments" className="pt-3">
            <div className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {attachments.length ? (
                attachments.map((a) => (
                  <div key={a.id} className="flex items-center justify-between rounded-md border p-2.5">
                    <div className="flex min-w-0 items-center gap-2">
                      <FileText className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{a.fileName}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatSize(a.fileSize)} · {a.uploaderName || `#${a.createBy}`}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {a.url && (
                        <a href={a.url} target="_blank" rel="noreferrer" download
                          className={buttonVariants({ variant: "ghost", size: "icon", className: "h-7 w-7" })}>
                          <Download className="h-3.5 w-3.5" />
                        </a>
                      )}
                      {hasPermission("project:attachment:remove") && (
                        <Button variant="ghost" size="icon" className="text-destructive h-7 w-7"
                          onClick={() => removeAttachmentMutation.mutate(a.id)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-8 text-center text-sm text-muted-foreground">
                  {t("project.attachment.empty")}
                </div>
              )}
            </div>

            {canAttach && (
              <div className="mt-3 flex justify-end">
                <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileSelected} />
                <Button size="sm" disabled={uploading} onClick={() => fileInputRef.current?.click()}>
                  <Upload className="mr-1.5 h-4 w-4" />
                  {uploading ? t("project.attachment.uploading") : t("project.attachment.upload")}
                </Button>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
