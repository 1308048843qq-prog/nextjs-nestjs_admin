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
import { Edit, Trash2, Move } from "lucide-react"
import { cn } from "@/lib/utils"
import { statusKey } from "@/lib/i18n-enums"
import type { SysPost, PostQueryParams } from "@/types/system"
import { TablePagination } from "@/components/table-pagination"
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from "@/components/ui/tooltip"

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

interface PostTableProps {
  items: SysPost[]
  total: number
  isLoading: boolean
  queryParams: PostQueryParams
  setQueryParams: React.Dispatch<React.SetStateAction<PostQueryParams>>
  onEdit: (post: SysPost) => void
  onDelete: (post: SysPost) => void
  onMove: (post: SysPost) => void
}

export function PostTable({
  items,
  total,
  isLoading,
  queryParams,
  setQueryParams,
  onEdit,
  onDelete,
  onMove,
}: PostTableProps) {
  const { t } = useTranslation()
  const columns = useMemo<ColumnDef<SysPost>[]>(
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
      { accessorKey: "postCode", header: t("system.post.fields.postCode") },
      { accessorKey: "postName", header: t("system.post.fields.postName") },
      { accessorKey: "sort", header: t("common.sort"), size: 70, meta: { className: "text-center" } },
      {
        accessorKey: "status",
        header: t("common.statusLabel"),
        cell: ({ row }) => (
          <Badge
            variant={row.original.status === 1 ? "default" : "destructive"}
            className={`text-xs ${row.original.status === 1 ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" : ""}`}
          >
            {t(statusKey(row.original.status))}
          </Badge>
        ),
      },
      {
        accessorKey: "createdAt",
        header: t("common.createdAt"),
        cell: ({ getValue }) => {
          const v = getValue() as string
          return v ? new Date(v).toLocaleString("zh-CN") : "-"
        },
      },
      {
        id: "actions",
        header: t("common.operation"),
        meta: { className: "text-center" },
        cell: ({ row }) => {
          const post = row.original
          return (
            <div className="flex items-center justify-center gap-1">
              <ActionTooltipButton
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                tooltip={t("移动层级")}
                onClick={() => onMove(post)}
              >
                <Move className="h-3.5 w-3.5" />
              </ActionTooltipButton>
              <ActionTooltipButton
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                tooltip={t("common.actions.edit")}
                onClick={() => onEdit(post)}
              >
                <Edit className="h-3.5 w-3.5" />
              </ActionTooltipButton>
              <ActionTooltipButton
                variant="ghost"
                size="icon"
                className="text-destructive h-7 w-7"
                tooltip={t("common.actions.delete")}
                onClick={() => onDelete(post)}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </ActionTooltipButton>
            </div>
          )
        },
      },
    ],
    [t, queryParams.page, queryParams.pageSize, onEdit, onDelete, onMove]
  )

  const table = useReactTable({
    data: items,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    pageCount: Math.ceil(total / (queryParams.pageSize || 10)),
  })

  const totalPages = Math.ceil(total / (queryParams.pageSize || 10))

  return (
    <TooltipProvider>
      <div className="rounded-lg border">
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
                      style={{
                        width: h.getSize() !== 150 ? h.getSize() : undefined,
                      }}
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
                <TableCell
                  colSpan={columns.length}
                  className="text-muted-foreground h-32 text-center"
                >
                  {t("common.loading")}
                </TableCell>
              </TableRow>
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="text-muted-foreground h-32 text-center"
                >
                  {t("common.noData")}
                </TableCell>
              </TableRow>
            ) : (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  className="hover:bg-muted/50 transition-colors"
                >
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
            page={queryParams.page || 1}
            pageSize={queryParams.pageSize || 10}
            total={total}
            onPageChange={(page) =>
              setQueryParams((p) => ({ ...p, page }))
            }
            onPageSizeChange={(pageSize) =>
              setQueryParams((p) => ({ ...p, pageSize, page: 1 }))
            }
          />
        )}
      </div>
    </TooltipProvider>
  )
}
