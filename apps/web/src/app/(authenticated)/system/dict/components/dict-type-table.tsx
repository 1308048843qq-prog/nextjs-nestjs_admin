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
import { Edit, List, Trash2 } from "lucide-react"
import { statusKey } from "@/lib/i18n-enums"
import type { SysDictType } from "@/types/system"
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

interface DictTypeTableProps {
  dictTypes: SysDictType[]
  isLoading: boolean
  onEdit: (type: SysDictType) => void
  onViewData: (type: SysDictType) => void
  onDelete: (type: SysDictType) => void
}

export function DictTypeTable({
  dictTypes,
  isLoading,
  onEdit,
  onViewData,
  onDelete,
}: DictTypeTableProps) {
  const { t } = useTranslation()
  const columns = useMemo<ColumnDef<SysDictType>[]>(
    () => [
      {
        id: "seq",
        header: t("common.seq"),
        size: 70,
        meta: { className: "text-center" },
        cell: ({ row }) => row.index + 1,
      },
      { accessorKey: "dictName", header: t("system.dict.type.fields.dictName") },
      {
        accessorKey: "dictType",
        header: t("system.dict.type.fields.dictType"),
        cell: ({ row }) => (
          <Button
            variant="link"
            className="h-auto p-0 text-blue-600 font-medium"
            onClick={() => onViewData(row.original)}
          >
            {row.original.dictType}
          </Button>
        ),
      },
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
        accessorKey: "remark",
        header: t("common.remark"),
        cell: ({ getValue }) => getValue() || "-",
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
          const item = row.original
          return (
            <div className="flex items-center justify-center gap-1">
              <ActionTooltipButton
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => onEdit(item)}
                tooltip={t("common.actions.edit")}
              >
                <Edit className="h-3.5 w-3.5" />
              </ActionTooltipButton>
              <ActionTooltipButton
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => onViewData(item)}
                tooltip={t("system.dict.type.viewData")}
              >
                <List className="h-3.5 w-3.5" />
              </ActionTooltipButton>
              <ActionTooltipButton
                variant="ghost"
                size="icon"
                className="text-destructive h-7 w-7"
                onClick={() => onDelete(item)}
                tooltip={t("common.actions.delete")}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </ActionTooltipButton>
            </div>
          )
        },
      },
    ],
    [t, onEdit, onViewData, onDelete]
  )

  const table = useReactTable({
    data: dictTypes,
    columns,
    getCoreRowModel: getCoreRowModel(),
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
                      className={metaClassName}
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
            ) : dictTypes.length === 0 ? (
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
                      <TableCell key={cell.id} className={metaClassName}>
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
    </TooltipProvider>
  )
}
