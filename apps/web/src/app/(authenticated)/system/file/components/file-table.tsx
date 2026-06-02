"use client"

import { useMemo, useCallback } from "react"
import { useTranslation } from "react-i18next"
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from "@/components/ui/tooltip"
import { Copy, ExternalLink, Trash2, Eye, Edit } from "lucide-react"
import { cn } from "@/lib/utils"
import type { SysFile } from "@/types/system"
import { TablePagination } from "@/components/table-pagination"

interface ActionTooltipButtonProps extends React.ComponentPropsWithoutRef<typeof Button> {
  tooltip: string
  children: React.ReactNode
}

function ActionTooltipButton({ tooltip, children, ...props }: ActionTooltipButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger render={(triggerProps) => <span {...triggerProps} />}>
        <Button {...props}>
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        {tooltip}
      </TooltipContent>
    </Tooltip>
  )
}

function formatBytes(bytes: number, decimals = 2) {
  if (bytes === 0) return "0 Bytes"
  const k = 1024
  const dm = decimals < 0 ? 0 : decimals
  const sizes = ["Bytes", "KB", "MB", "GB", "TB"]
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(dm))} ${sizes[i]}`
}

interface FileTableProps {
  files: SysFile[]
  total: number
  isLoading: boolean
  queryParams: { page: number; pageSize: number }
  setQueryParams: React.Dispatch<React.SetStateAction<{ page: number; pageSize: number }>>
  onDelete: (file: SysFile) => void
  onCopyLink: (url: string) => void
  onRename: (file: SysFile) => void
  onPreview: (file: SysFile) => void
  selectedIds: number[]
  onSelectedIdsChange: (ids: number[]) => void
}

export function FileTable({
  files,
  total,
  isLoading,
  queryParams,
  setQueryParams,
  onDelete,
  onCopyLink,
  onRename,
  onPreview,
  selectedIds,
  onSelectedIdsChange,
}: FileTableProps) {
  const { t } = useTranslation()

  // 检查是否为可预览的文本格式
  const isPreviewableText = (suffix?: string) => {
    if (!suffix) return false
    const s = suffix.toLowerCase().replace(".", "")
    return ["txt", "log", "json", "md", "yaml", "yml", "xml", "ini", "conf", "sh", "bat"].includes(s)
  }

  const columns = useMemo<ColumnDef<SysFile>[]>(
    () => [
      {
        id: "select",
        header: ({ table }) => (
          <Checkbox
            checked={table.getIsAllPageRowsSelected()}
            onCheckedChange={(v) => {
              table.toggleAllPageRowsSelected(!!v)
            }}
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(v) => {
              row.toggleSelected(!!v)
            }}
          />
        ),
        size: 40,
      },
      {
        id: "seq",
        header: t("common.seq"),
        size: 70,
        meta: { className: "text-center" },
        cell: ({ row }) =>
          ((queryParams.page ?? 1) - 1) * (queryParams.pageSize ?? 10) +
          row.index +
          1,
      },
      {
        accessorKey: "originalName",
        header: t("system.file.fields.originalName"),
        cell: ({ row }) => {
          const f = row.original
          const name = f.originalName || f.fileName
          return (
            <Tooltip>
              <TooltipTrigger className="cursor-default text-left max-w-[240px] truncate block font-medium">
                {name}
              </TooltipTrigger>
              <TooltipContent className="max-w-xs break-all">
                {name}
              </TooltipContent>
            </Tooltip>
          )
        },
      },
      {
        accessorKey: "fileType",
        header: t("system.file.fields.fileType"),
        meta: { className: "text-center" },
        cell: ({ getValue }) => (
          <span className="text-xs text-muted-foreground">{(getValue() as string) || "-"}</span>
        ),
      },
      {
        accessorKey: "fileSize",
        header: t("system.file.fields.fileSize"),
        meta: { className: "text-center" },
        cell: ({ getValue }) => formatBytes(Number(getValue()) || 0),
      },
      {
        accessorKey: "fileSuffix",
        header: t("system.file.fields.fileSuffix"),
        meta: { className: "text-center" },
        cell: ({ getValue }) => {
          const v = getValue() as string | null
          return (
            <Badge variant="outline" className="uppercase text-xs font-semibold">
              {v?.replace(".", "") || "-"}
            </Badge>
          )
        },
      },
      {
        accessorKey: "createdAt",
        header: t("system.file.fields.createdAt"),
        meta: { className: "text-center" },
        cell: ({ getValue }) => {
          const v = getValue() as string
          return v ? (
            <span className="text-xs text-muted-foreground">
              {new Date(v).toLocaleString("zh-CN")}
            </span>
          ) : (
            "-"
          )
        },
      },
      {
        id: "actions",
        header: t("common.operation"),
        meta: { className: "text-center" },
        cell: ({ row }) => {
          const file = row.original
          const canPreview = isPreviewableText(file.fileSuffix || undefined)

          return (
            <div className="flex items-center justify-center gap-1">
              {canPreview && (
                <ActionTooltipButton
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-primary"
                  onClick={() => onPreview(file)}
                  tooltip={t("system.file.actions.preview")}
                >
                  <Eye className="h-3.5 w-3.5" />
                </ActionTooltipButton>
              )}
              {file.url && (
                <>
                  <ActionTooltipButton
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    onClick={() => onCopyLink(file.url!)}
                    tooltip={t("system.file.actions.copyLink")}
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </ActionTooltipButton>
                  <Tooltip>
                    <TooltipTrigger render={(triggerProps) => <span {...triggerProps} />}>
                      <a
                        href={file.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center justify-center rounded-md text-sm font-medium hover:bg-muted hover:text-accent-foreground h-7 w-7 transition-colors"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </TooltipTrigger>
                    <TooltipContent>
                      {t("system.file.actions.openDirectLink")}
                    </TooltipContent>
                  </Tooltip>
                </>
              )}
              <ActionTooltipButton
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-amber-600 hover:bg-amber-50/50"
                onClick={() => onRename(file)}
                tooltip={t("system.file.actions.rename")}
              >
                <Edit className="h-3.5 w-3.5" />
              </ActionTooltipButton>
              <ActionTooltipButton
                variant="ghost"
                size="icon"
                className="text-destructive h-7 w-7 hover:bg-destructive/5"
                onClick={() => onDelete(file)}
                tooltip={t("common.actions.delete")}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </ActionTooltipButton>
            </div>
          )
        },
      },
    ],
    [t, queryParams.page, queryParams.pageSize, onDelete, onCopyLink, onRename, onPreview]
  )

  // 将外部传入的 selectedIds 转换为 React Table 的 rowSelection 格式，作为单一数据源
  const rowSelection = useMemo(() => {
    const selection: Record<string, boolean> = {}
    selectedIds.forEach((id) => {
      selection[String(id)] = true
    })
    return selection
  }, [selectedIds])

  const handleRowSelectionChange = useCallback(
    (updaterOrValue: any) => {
      const newSelection =
        typeof updaterOrValue === "function"
          ? updaterOrValue(rowSelection)
          : updaterOrValue
      const ids = Object.keys(newSelection)
        .filter((key) => newSelection[key])
        .map(Number)
      onSelectedIdsChange(ids)
    },
    [rowSelection, onSelectedIdsChange]
  )

  const table = useReactTable({
    data: files,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    pageCount: Math.ceil(total / (queryParams.pageSize || 10)),
    state: {
      rowSelection,
    },
    onRowSelectionChange: handleRowSelectionChange,
    getRowId: (row) => String(row.id),
  })

  return (
    <TooltipProvider>
      <div className="rounded-lg border bg-card flex-1 flex flex-col justify-between overflow-hidden">
      <div className="flex-1 overflow-auto">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((hg) => (
              <TableRow key={hg.id}>
                {hg.headers.map((h) => {
                  const metaClassName = (h.column.columnDef.meta as { className?: string })?.className
                  return (
                    <TableHead
                      key={h.id}
                      className={cn("text-center", metaClassName)}
                      style={{ width: h.getSize() !== 150 ? h.getSize() : undefined }}
                    >
                      {h.isPlaceholder
                        ? null
                        : flexRender(h.column.columnDef.header, h.getContext())}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="text-muted-foreground h-32 text-center">
                  {t("common.loading")}
                </TableCell>
              </TableRow>
            ) : files.length === 0 ? (
              <TableRow>
                <TableCell colSpan={columns.length} className="text-muted-foreground h-32 text-center">
                  {t("common.noData")}
                </TableCell>
              </TableRow>
            ) : (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id} className="hover:bg-muted/50 transition-colors">
                  {row.getVisibleCells().map((cell) => {
                    const metaClassName = (cell.column.columnDef.meta as { className?: string })?.className
                    return (
                      <TableCell key={cell.id} className={cn("text-center", metaClassName)}>
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    )
                  })}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
      {total > 0 && (
        <div className="border-t">
          <TablePagination
            page={queryParams.page}
            pageSize={queryParams.pageSize}
            total={total}
            onPageChange={(page) => setQueryParams((p) => ({ ...p, page }))}
            onPageSizeChange={(pageSize) => setQueryParams((p) => ({ ...p, pageSize, page: 1 }))}
          />
        </div>
      )}
      </div>
    </TooltipProvider>
  )
}
