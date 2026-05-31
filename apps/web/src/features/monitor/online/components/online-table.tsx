"use client"

import { useMemo } from "react"
import { useTranslation } from "react-i18next"
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from "@tanstack/react-table"
import { LogOut } from "lucide-react"
import dayjs from "@/lib/dayjs"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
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

export interface OnlineUser {
  jti: string
  userId: number
  username: string
  ip: string
  browser: string
  os: string
  loginAt: string
}

interface OnlineTableProps {
  items: OnlineUser[]
  isLoading: boolean
  onForceLogout: (user: OnlineUser) => void
}

export function OnlineTable({
  items,
  isLoading,
  onForceLogout,
}: OnlineTableProps) {
  const { t } = useTranslation()

  const columns = useMemo<ColumnDef<OnlineUser>[]>(
    () => [
      {
        id: "seq",
        header: t("common.seq"),
        size: 70,
        meta: { className: "text-center" },
        cell: ({ row }) => row.index + 1,
      },
      {
        accessorKey: "username",
        header: t("monitor.online.fields.username"),
      },
      { accessorKey: "ip", header: t("monitor.online.fields.ipaddr") },
      { accessorKey: "browser", header: t("monitor.online.fields.browser") },
      { accessorKey: "os", header: t("monitor.online.fields.os") },
      {
        accessorKey: "loginAt",
        header: t("monitor.online.fields.loginAt"),
        cell: ({ getValue }) => {
          const v = getValue() as string
          return v ? dayjs(v).format("YYYY-MM-DD HH:mm:ss") : "-"
        },
      },
      {
        id: "actions",
        header: t("common.operation"),
        meta: { className: "text-center" },
        cell: ({ row }) => (
          <div className="flex justify-center">
            <ActionTooltipButton
              variant="ghost"
              size="sm"
              className="text-destructive h-7"
              onClick={() => onForceLogout(row.original)}
              tooltip={t("monitor.online.forceLogout")}
            >
              <LogOut className="mr-1 h-3.5 w-3.5" />
              {t("monitor.online.forceLogout")}
            </ActionTooltipButton>
          </div>
        ),
      },
    ],
    [t, onForceLogout]
  )

  const table = useReactTable({
    data: items,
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
                  const metaClassName = (
                    h.column.columnDef.meta as { className?: string }
                  )?.className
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
                    const metaClassName = (
                      cell.column.columnDef.meta as { className?: string }
                    )?.className
                    return (
                      <TableCell
                        key={cell.id}
                        className={cn("text-center", metaClassName)}
                      >
                        {flexRender(
                          cell.column.columnDef.cell,
                          cell.getContext()
                        )}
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
