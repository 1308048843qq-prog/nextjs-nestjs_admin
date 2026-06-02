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
import { CheckCircle2, Edit, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"
import type { SysFileConfig } from "@/types/system"
import { TablePagination } from "@/components/table-pagination"
import { statusKey } from "@/lib/i18n-enums"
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

interface FileConfigTableProps {
  items: SysFileConfig[]
  total: number
  isLoading: boolean
  queryParams: { page: number; pageSize: number }
  setQueryParams: React.Dispatch<React.SetStateAction<{ page: number; pageSize: number }>>
  onEdit: (config: SysFileConfig) => void
  onDelete: (config: SysFileConfig) => void
  onSetMaster: (id: number) => void
}

export function FileConfigTable({
  items,
  total,
  isLoading,
  queryParams,
  setQueryParams,
  onEdit,
  onDelete,
  onSetMaster,
}: FileConfigTableProps) {
  const { t } = useTranslation()

  const columns = useMemo<ColumnDef<SysFileConfig>[]>(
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
        accessorKey: "name",
        header: t("system.fileConfig.fields.name"),
        cell: ({ getValue }) => (
          <span className="font-medium">{getValue() as string}</span>
        ),
      },
      {
        accessorKey: "storageType",
        header: t("system.fileConfig.fields.storageType"),
        meta: { className: "text-center" },
        cell: ({ getValue }) => (
          <Badge variant="outline">{(getValue() as string).toUpperCase()}</Badge>
        ),
      },
      {
        accessorKey: "master",
        header: t("system.fileConfig.fields.master"),
        meta: { className: "text-center" },
        cell: ({ getValue }) => {
          const v = getValue() as number
          return v === 1 ? (
            <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20">
              {t("common.yesNo.yes")}
            </Badge>
          ) : (
            <span className="text-muted-foreground text-xs">-</span>
          )
        },
      },
      {
        accessorKey: "endpoint",
        header: t("system.fileConfig.fields.endpoint"),
        meta: { className: "text-center" },
        cell: ({ getValue }) => (
          <span className="max-w-[200px] truncate inline-block">{(getValue() as string) || "-"}</span>
        ),
      },
      {
        accessorKey: "bucketName",
        header: t("system.fileConfig.fields.bucketName"),
        cell: ({ getValue }) => (getValue() as string) || "-",
      },
      {
        accessorKey: "status",
        header: t("common.statusLabel"),
        meta: { className: "text-center" },
        cell: ({ getValue }) => {
          const s = getValue() as number
          return (
            <Badge
              variant={s === 1 ? "default" : "destructive"}
              className={s === 1 ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" : ""}
            >
              {t(statusKey(s))}
            </Badge>
          )
        },
      },
      {
        accessorKey: "createdAt",
        header: t("common.createdAt"),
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
          const config = row.original
          return (
            <div className="flex items-center justify-center gap-1">
              {config.master !== 1 && (
                <ActionTooltipButton
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-emerald-600"
                  onClick={() => onSetMaster(config.id)}
                  tooltip={t("system.fileConfig.setAsMaster")}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                </ActionTooltipButton>
              )}
              <ActionTooltipButton
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => onEdit(config)}
                tooltip={t("common.actions.edit")}
              >
                <Edit className="h-3.5 w-3.5" />
              </ActionTooltipButton>
              <ActionTooltipButton
                variant="ghost"
                size="icon"
                className="text-destructive h-7 w-7"
                onClick={() => onDelete(config)}
                tooltip={t("common.actions.delete")}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </ActionTooltipButton>
            </div>
          )
        },
      },
    ],
    [t, queryParams.page, queryParams.pageSize, onEdit, onDelete, onSetMaster]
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
