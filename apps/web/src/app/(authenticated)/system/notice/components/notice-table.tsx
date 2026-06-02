"use client"

import { useMemo } from "react"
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
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from "@/components/ui/tooltip"
import { Edit, Send, Trash2, List, RotateCcw } from "lucide-react"
import { cn } from "@/lib/utils"
import type { SysNotice } from "@/types/system"
import { TablePagination } from "@/components/table-pagination"

interface ActionTooltipButtonProps extends React.ComponentPropsWithoutRef<typeof Button> {
  tooltip: string
  children: React.ReactNode
}

function ActionTooltipButton({ tooltip, children, ...props }: ActionTooltipButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger render={<span />}>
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

interface NoticeTableProps {
  items: SysNotice[]
  total: number
  isLoading: boolean
  queryParams: { page: number; pageSize: number }
  setQueryParams: React.Dispatch<React.SetStateAction<{ page: number; pageSize: number }>>
  onEdit: (notice: SysNotice) => void
  onDelete: (notice: SysNotice) => void
  onPublish: (id: number) => void
  onShowLogs: (notice: SysNotice) => void
  onRetry: (notice: SysNotice) => void
}

export function NoticeTable({
  items,
  total,
  isLoading,
  queryParams,
  setQueryParams,
  onEdit,
  onDelete,
  onPublish,
  onShowLogs,
  onRetry,
}: NoticeTableProps) {
  const { t, i18n } = useTranslation()
  const dateLocale = useMemo(() => {
    const lang = i18n.language || "en"
    if (lang.toLowerCase().startsWith("zh")) return "zh-CN"
    if (lang.toLowerCase().startsWith("en")) return "en-US"
    return lang
  }, [i18n.language])

  const columns = useMemo<ColumnDef<SysNotice>[]>(
    () => [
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
        accessorKey: "title",
        header: t("system.notice.fields.title"),
        cell: ({ getValue }) => (
          <span className="font-semibold max-w-sm truncate block">
            {getValue() as string}
          </span>
        ),
      },
      {
        accessorKey: "noticeType",
        header: t("system.notice.fields.type"),
        meta: { className: "text-center" },
        cell: ({ getValue }) => {
          const type = getValue() as number
          return (
            <Badge
              variant={type === 1 ? "secondary" : "outline"}
              className={type === 2 ? "border-amber-500/30 text-amber-600 bg-amber-500/5" : ""}
            >
              {type === 1 ? t("system.notice.type.notification") : t("system.notice.type.announcement")}
            </Badge>
          )
        },
      },
      {
        accessorKey: "targetType",
        header: t("system.notice.fields.target"),
        meta: { className: "text-center" },
        cell: ({ getValue }) => {
          const v = getValue() as number
          return (
            <span className="text-sm">
              {v === 1 && t("system.notice.target.specified")}
              {v === 2 && t("system.notice.target.dept")}
              {v === 3 && t("system.notice.target.all")}
            </span>
          )
        },
      },
      {
        accessorKey: "status",
        header: t("system.notice.fields.status"),
        meta: { className: "text-center" },
        cell: ({ getValue }) => {
          const s = getValue() as number
          return (
            <Badge
              variant={s === 1 ? "default" : "secondary"}
              className={s === 1 ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" : ""}
            >
              {s === 1 ? t("system.notice.status.published") : t("system.notice.status.draft")}
            </Badge>
          )
        },
      },
      {
        accessorKey: "createdAt",
        header: t("system.notice.fields.createdAt"),
        meta: { className: "text-center" },
        cell: ({ getValue }) => {
          const v = getValue() as string
          return v ? (
            <span className="text-xs text-muted-foreground">
              {new Date(v).toLocaleString(dateLocale)}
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
          const notice = row.original
          return (
            <div className="flex items-center justify-center gap-1">
              {notice.status !== 1 ? (
                <ActionTooltipButton
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-emerald-600"
                  onClick={() => onPublish(notice.id)}
                  tooltip={t("system.notice.actions.publish")}
                >
                  <Send className="h-3.5 w-3.5" />
                </ActionTooltipButton>
              ) : (
                <>
                  <ActionTooltipButton
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-blue-600"
                    onClick={() => onShowLogs(notice)}
                    tooltip={t("system.notice.actions.pushAudit")}
                  >
                    <List className="h-3.5 w-3.5" />
                  </ActionTooltipButton>
                  <ActionTooltipButton
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-amber-600"
                    onClick={() => onRetry(notice)}
                    tooltip={t("system.notice.actions.retryPush")}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </ActionTooltipButton>
                </>
              )}
              <ActionTooltipButton
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => onEdit(notice)}
                tooltip={t("common.actions.edit")}
              >
                <Edit className="h-3.5 w-3.5" />
              </ActionTooltipButton>
              <ActionTooltipButton
                variant="ghost"
                size="icon"
                className="text-destructive h-7 w-7"
                onClick={() => onDelete(notice)}
                tooltip={t("common.actions.delete")}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </ActionTooltipButton>
            </div>
          )
        },
      },
    ],
    [t, queryParams.page, queryParams.pageSize, onEdit, onDelete, onPublish, onShowLogs, onRetry, dateLocale]
  )

  const table = useReactTable({
    data: items,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    pageCount: Math.ceil(total / (queryParams.pageSize || 10)),
  })

  return (
    <TooltipProvider>
      <div className="rounded-lg border bg-card">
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
          ) : items.length === 0 ? (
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
      {total > 0 && (
        <TablePagination
          page={queryParams.page}
          pageSize={queryParams.pageSize}
          total={total}
          onPageChange={(page) => setQueryParams((p) => ({ ...p, page }))}
          onPageSizeChange={(pageSize) => setQueryParams((p) => ({ ...p, pageSize, page: 1 }))}
        />
      )}
      </div>
    </TooltipProvider>
  )
}
