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
import { Progress } from "@/components/ui/progress"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Eye, Edit, Trash2 } from "lucide-react"
import type { Project, ProjectQueryParams } from "@/types/project"
import { TablePagination } from "@/components/table-pagination"
import { useDict } from "@/hooks/use-dict"
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from "@/components/ui/tooltip"

const STATUS_VARIANT: Record<number, string> = {
  0: "bg-muted text-muted-foreground border-transparent",
  1: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  2: "bg-emerald-500/10 text-emerald-600 border-emerald-500/20",
  3: "bg-zinc-500/10 text-zinc-600 border-zinc-500/20",
}

const PRIORITY_VARIANT: Record<number, string> = {
  1: "bg-zinc-500/10 text-zinc-600 border-zinc-500/20",
  2: "bg-blue-500/10 text-blue-600 border-blue-500/20",
  3: "bg-amber-500/10 text-amber-600 border-amber-500/20",
  4: "bg-red-500/10 text-red-600 border-red-500/20",
}

interface ProjectTableProps {
  items: Project[]
  total: number
  queryParams: ProjectQueryParams
  setQueryParams: React.Dispatch<React.SetStateAction<ProjectQueryParams>>
  onView: (project: Project) => void
  onEdit: (project: Project) => void
  onDelete: (project: Project) => void
}

export function ProjectTable({
  items,
  total,
  queryParams,
  setQueryParams,
  onView,
  onEdit,
  onDelete,
}: ProjectTableProps) {
  const { t } = useTranslation()
  const { getLabel: statusLabel } = useDict("project_status")
  const { getLabel: priorityLabel } = useDict("project_priority")
  const { getLabel: typeLabel } = useDict("project_type")

  const columns = useMemo<ColumnDef<Project>[]>(
    () => [
      { accessorKey: "projectNo", header: t("project.fields.projectNo"), size: 150 },
      {
        accessorKey: "name",
        header: t("project.fields.name"),
        cell: ({ row }) => (
          <button
            type="button"
            className="text-primary hover:underline font-medium text-left"
            onClick={() => onView(row.original)}
          >
            {row.original.name}
          </button>
        ),
      },
      {
        accessorKey: "projectType",
        header: t("project.fields.type"),
        cell: ({ row }) =>
          row.original.projectType ? typeLabel(row.original.projectType) : "-",
      },
      {
        accessorKey: "priority",
        header: t("project.fields.priority"),
        meta: { className: "text-center" },
        cell: ({ row }) => (
          <Badge className={`text-xs ${PRIORITY_VARIANT[row.original.priority] ?? ""}`}>
            {priorityLabel(row.original.priority)}
          </Badge>
        ),
      },
      {
        accessorKey: "status",
        header: t("project.fields.status"),
        meta: { className: "text-center" },
        cell: ({ row }) => (
          <Badge className={`text-xs ${STATUS_VARIANT[row.original.status] ?? ""}`}>
            {statusLabel(row.original.status)}
          </Badge>
        ),
      },
      {
        accessorKey: "ownerName",
        header: t("project.fields.owner"),
        cell: ({ row }) => row.original.ownerName || "-",
      },
      {
        accessorKey: "progress",
        header: t("project.fields.progress"),
        size: 140,
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <Progress value={row.original.progress} className="w-20" />
            <span className="text-xs text-muted-foreground w-9 text-right">
              {row.original.progress}%
            </span>
          </div>
        ),
      },
      {
        id: "taskStat",
        header: t("project.fields.taskStat"),
        meta: { className: "text-center" },
        cell: ({ row }) =>
          `${row.original.taskDoneCount ?? 0}/${row.original.taskCount ?? 0}`,
      },
      {
        id: "actions",
        header: t("common.operation"),
        meta: { className: "text-center" },
        cell: ({ row }) => {
          const project = row.original
          return (
            <div className="flex items-center justify-center gap-1">
              <Tooltip>
                <TooltipTrigger render={(p) => <span {...p} />}>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onView(project)}>
                    <Eye className="h-3.5 w-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{t("common.actions.view")}</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger render={(p) => <span {...p} />}>
                  <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onEdit(project)}>
                    <Edit className="h-3.5 w-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{t("common.actions.edit")}</TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger render={(p) => <span {...p} />}>
                  <Button variant="ghost" size="icon" className="text-destructive h-7 w-7" onClick={() => onDelete(project)}>
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{t("common.actions.delete")}</TooltipContent>
              </Tooltip>
            </div>
          )
        },
      },
    ],
    [t, onView, onEdit, onDelete, statusLabel, priorityLabel, typeLabel]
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
                    <TableHead key={h.id} className={metaClassName}>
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
            {table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow key={row.id}>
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
            ) : (
              <TableRow>
                <TableCell colSpan={columns.length} className="h-24 text-center text-muted-foreground">
                  {t("common.noData")}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        <TablePagination
          page={queryParams.page || 1}
          pageSize={queryParams.pageSize || 10}
          total={total}
          onPageChange={(page) => setQueryParams((p) => ({ ...p, page }))}
          onPageSizeChange={(pageSize) => setQueryParams((p) => ({ ...p, page: 1, pageSize }))}
        />
      </div>
    </TooltipProvider>
  )
}
