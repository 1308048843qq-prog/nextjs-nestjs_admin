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
import { Switch } from "@/components/ui/switch"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Edit, Shield, Trash2 } from "lucide-react"
import { cn } from "@/lib/utils"
import type { SysRole, RoleQueryParams } from "@/types/system"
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

interface RoleTableProps {
  items: SysRole[]
  total: number
  isLoading: boolean
  queryParams: RoleQueryParams
  setQueryParams: React.Dispatch<React.SetStateAction<RoleQueryParams>>
  onEdit: (role: SysRole) => void
  onAssignMenus: (role: SysRole) => void
  onDelete: (role: SysRole) => void
  onStatusChange: (id: number, status: number) => void
}

export function RoleTable({
  items,
  total,
  isLoading,
  queryParams,
  setQueryParams,
  onEdit,
  onAssignMenus,
  onDelete,
  onStatusChange,
}: RoleTableProps) {
  const { t } = useTranslation()
  const columns = useMemo<ColumnDef<SysRole>[]>(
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
      { accessorKey: "name", header: t("system.role.fields.name") },
      { accessorKey: "code", header: t("system.role.fields.code") },
      {
        accessorKey: "status",
        header: t("system.role.fields.status"),
        cell: ({ row }) => (
          <Switch
            checked={row.original.status === 1}
            onCheckedChange={(checked) =>
              onStatusChange(row.original.id, checked ? 1 : 0)
            }
          />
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
          const role = row.original
          return (
            <div className="flex items-center justify-center gap-1">
              <ActionTooltipButton
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => onEdit(role)}
                tooltip={t("common.actions.edit")}
              >
                <Edit className="h-3.5 w-3.5" />
              </ActionTooltipButton>
              <ActionTooltipButton
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => onAssignMenus(role)}
                tooltip={t("system.role.assignMenu")}
              >
                <Shield className="h-3.5 w-3.5" />
              </ActionTooltipButton>
              <ActionTooltipButton
                variant="ghost"
                size="icon"
                className="text-destructive h-7 w-7"
                onClick={() => onDelete(role)}
                tooltip={t("common.actions.delete")}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </ActionTooltipButton>
            </div>
          )
        },
      },
    ],
    [t, queryParams.page, queryParams.pageSize, onEdit, onAssignMenus, onDelete, onStatusChange]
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
