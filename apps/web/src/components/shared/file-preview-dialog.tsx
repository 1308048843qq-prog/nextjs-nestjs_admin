"use client"

import { useTranslation } from "react-i18next"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Download, ExternalLink, FileText, Music, Video, Image } from "lucide-react"

interface FilePreviewDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  file: {
    url: string
    name: string
    type?: string
    size?: number
  } | null
}

function getFileCategory(name: string, type?: string): string {
  const ext = name.split(".").pop()?.toLowerCase() || ""
  if (type?.startsWith("image/") || ["jpg", "jpeg", "png", "gif", "webp", "svg", "bmp"].includes(ext)) return "image"
  if (type?.startsWith("video/") || ["mp4", "webm", "ogg", "mov", "avi"].includes(ext)) return "video"
  if (type?.startsWith("audio/") || ["mp3", "wav", "ogg", "aac", "flac"].includes(ext)) return "audio"
  if (type === "application/pdf" || ext === "pdf") return "pdf"
  if (["txt", "json", "js", "ts", "tsx", "jsx", "css", "html", "md", "yml", "yaml", "xml", "csv", "log", "sh", "py", "java", "go", "rs"].includes(ext)) return "text"
  return "other"
}

function formatFileSize(bytes?: number): string {
  if (!bytes) return ""
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function FilePreviewDialog({
  open,
  onOpenChange,
  file,
}: FilePreviewDialogProps) {
  const { t } = useTranslation()

  if (!file) return null

  const category = getFileCategory(file.name, file.type)

  const renderPreview = () => {
    switch (category) {
      case "image":
        return (
          <div className="flex items-center justify-center p-4">
            <img
              src={file.url}
              alt={file.name}
              className="max-h-[70vh] max-w-full object-contain rounded-lg"
            />
          </div>
        )
      case "video":
        return (
          <div className="p-4">
            <video
              src={file.url}
              controls
              className="w-full max-h-[70vh] rounded-lg"
            >
              {t("filePreview.videoNotSupported")}
            </video>
          </div>
        )
      case "audio":
        return (
          <div className="flex flex-col items-center justify-center gap-4 p-8">
            <Music className="h-16 w-16 text-muted-foreground" />
            <audio src={file.url} controls className="w-full max-w-md">
              {t("filePreview.audioNotSupported")}
            </audio>
          </div>
        )
      case "pdf":
        return (
          <iframe
            src={file.url}
            className="w-full h-[70vh] rounded-lg border-0"
            title={file.name}
          />
        )
      case "text":
        return (
          <div className="p-4">
            <pre className="bg-muted rounded-lg p-4 text-xs overflow-auto max-h-[70vh] whitespace-pre-wrap break-all font-mono">
              {t("filePreview.loading")}
            </pre>
          </div>
        )
      default:
        return (
          <div className="flex flex-col items-center justify-center gap-4 p-8 text-muted-foreground">
            <FileText className="h-16 w-16" />
            <p>{t("filePreview.unsupportedType")}</p>
          </div>
        )
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 pr-8">
            {category === "image" && <Image className="h-4 w-4" />}
            {category === "video" && <Video className="h-4 w-4" />}
            {category === "audio" && <Music className="h-4 w-4" />}
            {(category === "text" || category === "pdf") && <FileText className="h-4 w-4" />}
            <span className="truncate">{file.name}</span>
            {file.size && (
              <span className="text-xs text-muted-foreground font-normal">
                ({formatFileSize(file.size)})
              </span>
            )}
          </DialogTitle>
        </DialogHeader>

        {renderPreview()}

        <div className="flex justify-end gap-2 pt-2 border-t">
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.open(file.url, "_blank")}
          >
            <Download className="mr-1.5 h-3.5 w-3.5" />
            {t("filePreview.download")}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => window.open(file.url, "_blank", "noopener,noreferrer")}
          >
            <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
            {t("filePreview.openInNewWindow")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
