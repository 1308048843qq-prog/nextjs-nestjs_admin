"use client"

import { useRef, useState } from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { projectAttachmentApi, sysFileApi } from "@/lib/api"
import { usePermissions } from "@/hooks/use-permissions"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Upload, Download, Trash2, FileText } from "lucide-react"
import type { ProjectAttachment } from "@/types/project"

function formatSize(size?: string | null) {
  const n = Number(size ?? 0)
  if (!n) return "-"
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / 1024 / 1024).toFixed(1)} MB`
}

interface AttachmentsTabProps {
  projectId: number
  onMutated: () => void
}

export function AttachmentsTab({ projectId, onMutated }: AttachmentsTabProps) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { hasPermission } = usePermissions()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = useState(false)

  const canAttach = hasPermission("project:attachment:add")
  const canRemove = hasPermission("project:attachment:remove")

  const { data: attachments = [] } = useQuery<ProjectAttachment[]>({
    queryKey: ["project-attachments", projectId],
    queryFn: () => projectAttachmentApi.list({ projectId }),
  })

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["project-attachments", projectId] })
    onMutated()
  }

  const removeMutation = useMutation({
    mutationFn: (id: number) => projectAttachmentApi.remove(id),
    onSuccess: () => {
      toast.success(t("common.deleteSuccess"))
      invalidate()
    },
    onError: (err: any) => toast.error(err?.response?.data?.message || t("common.deleteFail")),
  })

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const uploaded: any = await sysFileApi.upload(file)
      await projectAttachmentApi.create({ projectId, fileId: uploaded.id })
      toast.success(t("project.attachment.uploaded"))
      invalidate()
    } catch (err: any) {
      toast.error(err?.response?.data?.message || t("project.attachment.uploadFail"))
    } finally {
      setUploading(false)
      if (fileInputRef.current) fileInputRef.current.value = ""
    }
  }

  return (
    <div className="space-y-4">
      {canAttach && (
        <div className="flex justify-end">
          <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileSelected} />
          <Button size="sm" disabled={uploading} onClick={() => fileInputRef.current?.click()}>
            <Upload className="mr-1.5 h-4 w-4" />
            {uploading ? t("project.attachment.uploading") : t("project.attachment.upload")}
          </Button>
        </div>
      )}

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("project.attachment.fileName")}</TableHead>
              <TableHead className="text-center">{t("project.attachment.fileSize")}</TableHead>
              <TableHead>{t("project.attachment.uploader")}</TableHead>
              <TableHead>{t("project.fields.createdAt")}</TableHead>
              <TableHead className="text-center">{t("common.operation")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {attachments.length ? (
              attachments.map((a) => (
                <TableRow key={a.id}>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-muted-foreground" />
                      <span className="font-medium">{a.fileName}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-center">{formatSize(a.fileSize)}</TableCell>
                  <TableCell>{a.uploaderName || `#${a.createBy}`}</TableCell>
                  <TableCell>{new Date(a.createdAt).toLocaleString("zh-CN")}</TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-1">
                      {a.url && (
                        <a href={a.url} target="_blank" rel="noreferrer" download
                          className={buttonVariants({ variant: "ghost", size: "icon", className: "h-7 w-7" })}>
                          <Download className="h-3.5 w-3.5" />
                        </a>
                      )}
                      {canRemove && (
                        <Button variant="ghost" size="icon" className="text-destructive h-7 w-7"
                          onClick={() => removeMutation.mutate(a.id)}>
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={5} className="h-20 text-center text-muted-foreground">
                  {t("project.attachment.empty")}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
