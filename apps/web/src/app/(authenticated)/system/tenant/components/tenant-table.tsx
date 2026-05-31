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
import { Edit, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"
import { statusKey } from "@/lib/i18n-enums"
import type { SysTenant } from "@/types/system"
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

interface TenantTableProps {
  items: SysTenant[]
  total: number
  isLoading: boolean
  queryParams: {
    page: number
    pageSize: number
  }
  setQueryParams: React.Dispatch<React.SetStateAction<{
    page: number
    pageSize: number
  }>>
  onEdit: (tenant: SysTenant) => void
  onDelete: (tenant: SysTenant) => void
}

export function TenantTable({
  items,
  total,
  isLoading,
  queryParams,
  setQueryParams,
  onEdit,
  onDelete,
}: TenantTableProps) {
  const { t } = useTranslation()
  const columns = useMemo<ColumnDef<SysTenant>[]>(
    () => [
      {
        id: "seq",
        header: t("common.seq"),
        size: 70,
        meta: { className: "text-center" },
        cell: ({ row }) =>
          (queryParams.page - 1) * queryParams.pageSize +
          row.index +
          1,
      },
      { accessorKey: "tenantCode", header: t("system.tenant.fields.tenantCode") },
      { accessorKey: "tenantName", header: t("system.tenant.fields.tenantName") },
      { accessorKey: "contactName", header: t("system.tenant.fields.contactName") },
      { accessorKey: "contactPhone", header: t("system.tenant.fields.contactPhone") },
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
          const tenant = row.original
          return (
            <div className="flex items-center justify-center gap-1">
              <ActionTooltipButton
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => onEdit(tenant)}
                tooltip={t("common.actions.edit")}
              >
                <Edit className="h-3.5 w-3.5" />
              </ActionTooltipButton>
              <ActionTooltipButton
                variant="ghost"
                size="icon"
                className="text-destructive h-7 w-7"
                onClick={() => onDelete(tenant)}
                tooltip={t("common.actions.delete")}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </ActionTooltipButton>
            </div>
          )
        },
      },
    ],
    [t, queryParams.page, queryParams.pageSize, onEdit, onDelete]
  )

  const table = useReactTable({
    data: items,
    columns,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    pageCount: Math.ceil(total / queryParams.pageSize),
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
            page={queryParams.page}
            pageSize={queryParams.pageSize}
            total={total}
            onPageChange={(page) =>
              setQueryParams((p) => ({ ...p, page }))
            }
          />
        )}
      </div>
    </TooltipProvider>
  )
}
