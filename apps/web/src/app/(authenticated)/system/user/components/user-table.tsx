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
import { Switch } from "@/components/ui/switch"
import { Checkbox } from "@/components/ui/checkbox"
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
import { Edit, KeyRound, Trash2, Check, X, LogOut, UserCheck } from "lucide-react"
import { cn } from "@/lib/utils"
import type { SysUser, UserQueryParams } from "@/types/system"
import { TablePagination } from "@/components/table-pagination"

// 包装支持高级 Tooltip 提示的按钮组件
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

// 后端在列表中附带返回部门名称（deptName），但其非领域实体的核心字段，
// 故在表格内局部扩展类型以便展示。
type UserRow = SysUser & { deptName?: string }

import { Badge } from "@/components/ui/badge"

interface UserTableProps {
  users: SysUser[]
  total: number
  isLoading: boolean
  queryParams: UserQueryParams
  setQueryParams: React.Dispatch<React.SetStateAction<UserQueryParams>>
  onEdit: (user: SysUser) => void
  onResetPwd: (user: SysUser) => void
  onDelete: (user: SysUser) => void
  onStatusChange: (id: number, status: number) => void
  selectedIds: number[]
  onSelectedIdsChange: (ids: number[]) => void
  onApprove: (user: SysUser) => void
  onReject: (user: SysUser) => void
  onQuitChange: (id: number, isQuit: number) => void
}

export function UserTable({
  users,
  total,
  isLoading,
  queryParams,
  setQueryParams,
  onEdit,
  onResetPwd,
  onDelete,
  onStatusChange,
  selectedIds,
  onSelectedIdsChange,
  onApprove,
  onReject,
  onQuitChange,
}: UserTableProps) {
  const { t } = useTranslation()

  const columns = useMemo<ColumnDef<UserRow>[]>(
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
        accessorKey: "username",
        header: t("system.user.fields.username"),
      },
      {
        accessorKey: "nickname",
        header: t("system.user.fields.nickname"),
        cell: ({ getValue }) => getValue() || "-",
      },
      {
        accessorKey: "deptName",
        header: t("system.user.fields.dept"),
        cell: ({ row }) => row.original.deptName || "-",
      },
      {
        accessorKey: "phone",
        header: t("system.user.fields.phone"),
        cell: ({ getValue }) => getValue() || "-",
      },
      {
        accessorKey: "status",
        header: t("system.user.fields.status"),
        cell: ({ row }) => {
          const status = row.original.status
          const isQuit = row.original.isQuit

          if (isQuit === 1) {
            return <Badge variant="secondary" className="bg-muted text-muted-foreground">{t("system.user.status.resigned")}</Badge>
          }

          if (status === 2) {
            return <Badge variant="outline" className="text-amber-500 border-amber-500 bg-amber-50/50">{t("system.user.status.pending")}</Badge>
          }
          if (status === 3) {
            return <Badge variant="destructive" className="bg-destructive/10 text-destructive border-destructive/20">{t("system.user.status.rejected")}</Badge>
          }

          return (
            <Switch
              checked={status === 1}
              onCheckedChange={(checked) => {
                onStatusChange(row.original.id, checked ? 1 : 0)
              }}
            />
          )
        },
      },
      {
        accessorKey: "createdAt",
        header: t("common.createdAt"),
        cell: ({ getValue }) => {
          const val = getValue() as string
          return val ? new Date(val).toLocaleString("zh-CN") : "-"
        },
      },
      {
        id: "actions",
        header: t("common.operation"),
        meta: { className: "text-center" },
        cell: ({ row }) => {
          const user = row.original
          const isPendingApprove = user.status === 2 && user.isQuit !== 1

          return (
            <div className="flex items-center justify-center gap-1">
              {isPendingApprove ? (
                <>
                  <ActionTooltipButton
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50"
                    tooltip={t("system.user.actions.approve")}
                    onClick={() => onApprove(user)}
                  >
                    <Check className="h-4 w-4" />
                  </ActionTooltipButton>
                  <ActionTooltipButton
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-destructive hover:bg-destructive/5"
                    tooltip={t("system.user.actions.reject")}
                    onClick={() => onReject(user)}
                  >
                    <X className="h-4 w-4" />
                  </ActionTooltipButton>
                </>
              ) : (
                <>
                  <ActionTooltipButton
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7"
                    tooltip={t("common.actions.edit")}
                    onClick={() => onEdit(user)}
                  >
                    <Edit className="h-3.5 w-3.5" />
                  </ActionTooltipButton>
                  <ActionTooltipButton
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 text-amber-600 hover:bg-amber-50/50"
                    tooltip={t("system.user.resetPwd")}
                    onClick={() => onResetPwd(user)}
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                  </ActionTooltipButton>
                  {user.isQuit === 1 ? (
                    <ActionTooltipButton
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-emerald-600 hover:bg-emerald-50"
                      tooltip={t("system.user.actions.hire")}
                      onClick={() => onQuitChange(user.id, 0)}
                    >
                      <UserCheck className="h-4 w-4" />
                    </ActionTooltipButton>
                  ) : (
                    <ActionTooltipButton
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:bg-muted"
                      tooltip={t("system.user.actions.quit")}
                      onClick={() => onQuitChange(user.id, 1)}
                    >
                      <LogOut className="h-3.5 w-3.5" />
                    </ActionTooltipButton>
                  )}
                  <ActionTooltipButton
                    variant="ghost"
                    size="icon"
                    className="text-destructive h-7 w-7 hover:bg-destructive/5"
                    tooltip={t("common.actions.delete")}
                    onClick={() => onDelete(user)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </ActionTooltipButton>
                </>
              )}
            </div>
          )
        },
      },
    ],
    [t, queryParams.page, queryParams.pageSize, onEdit, onResetPwd, onDelete, onStatusChange, onApprove, onReject, onQuitChange]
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

  const table = useReactTable<UserRow>({
    data: users,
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
      <div className="rounded-lg border bg-card">
      <Table>
        <TableHeader>
          {table.getHeaderGroups().map((headerGroup) => (
            <TableRow key={headerGroup.id}>
              {headerGroup.headers.map((header) => {
                const metaClassName = (header.column.columnDef.meta as { className?: string })?.className
                return (
                  <TableHead
                    key={header.id}
                    className={cn("text-center", metaClassName)}
                    style={{
                      width: header.getSize() !== 150 ? header.getSize() : undefined,
                    }}
                  >
                    {header.isPlaceholder
                      ? null
                      : flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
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
          ) : users.length === 0 ? (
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
                data-state={row.getIsSelected() && "selected"}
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
