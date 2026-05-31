"use client"

import { useTranslation } from "react-i18next"
import { Badge } from "@/components/ui/badge"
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
import {
  Building2,
  ChevronDown,
  ChevronRight,
  Edit,
  Plus,
  Trash2,
} from "lucide-react"
import type { SysDept } from "@/types/system"
import { statusKey } from "@/lib/i18n-enums"

interface ActionTooltipButtonProps extends React.ComponentPropsWithoutRef<typeof Button> {
  tooltip: string;
  children: React.ReactNode;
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
  );
}

interface DeptTableProps {
  deptTree: SysDept[]
  isLoading: boolean
  expandedIds: Set<number>
  toggleExpand: (id: number) => void
  onEdit: (dept: SysDept) => void
  onAddChild: (parentId: number) => void
  onDelete: (dept: SysDept) => void
}

function DeptTreeRow({
  dept,
  level,
  expandedIds,
  toggleExpand,
  onEdit,
  onAddChild,
  onDelete,
}: {
  dept: SysDept
  level: number
  expandedIds: Set<number>
  toggleExpand: (id: number) => void
  onEdit: (d: SysDept) => void
  onAddChild: (parentId: number) => void
  onDelete: (d: SysDept) => void
}) {
  const { t } = useTranslation()
  const hasChildren = dept.children && dept.children.length > 0
  const isExpanded = expandedIds.has(dept.id)

  return (
    <>
      <TableRow className="hover:bg-muted/50 transition-colors">
        <TableCell>
          <div
            className="flex items-center gap-1"
            style={{ paddingLeft: `${level * 24}px` }}
          >
            {hasChildren ? (
              <button
                onClick={() => toggleExpand(dept.id)}
                className="hover:bg-muted rounded p-0.5"
              >
                {isExpanded ? (
                  <ChevronDown className="h-4 w-4" />
                ) : (
                  <ChevronRight className="h-4 w-4" />
                )}
              </button>
            ) : (
              <span className="w-5" />
            )}
            <Building2 className="h-4 w-4 text-blue-500" />
            <span className="text-sm font-medium">{dept.deptName}</span>
          </div>
        </TableCell>
        <TableCell className="text-muted-foreground text-sm text-center">
          {dept.leader || "-"}
        </TableCell>
        <TableCell className="text-muted-foreground text-sm text-center">
          {dept.phone || "-"}
        </TableCell>
        <TableCell className="text-muted-foreground text-sm text-center">
          {dept.email || "-"}
        </TableCell>
        <TableCell className="text-center text-sm">{dept.sort}</TableCell>
        <TableCell className="text-center">
          <Badge
            variant={dept.status === 1 ? "default" : "destructive"}
            className={`text-xs ${dept.status === 1 ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" : ""}`}
          >
            {t(statusKey(dept.status))}
          </Badge>
        </TableCell>
        <TableCell className="text-center">
          <div className="flex items-center justify-center gap-1">
            <ActionTooltipButton
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => onEdit(dept)}
              tooltip={t("common.actions.edit")}
            >
              <Edit className="h-3.5 w-3.5" />
            </ActionTooltipButton>
            <ActionTooltipButton
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => onAddChild(dept.id)}
              tooltip={t("common.actions.add")}
            >
              <Plus className="h-3.5 w-3.5" />
            </ActionTooltipButton>
            <ActionTooltipButton
              variant="ghost"
              size="icon"
              className="text-destructive h-7 w-7"
              onClick={() => onDelete(dept)}
              tooltip={t("common.actions.delete")}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </ActionTooltipButton>
          </div>
        </TableCell>
      </TableRow>
      {hasChildren &&
        isExpanded &&
        dept.children!.map((child) => (
          <DeptTreeRow
            key={child.id}
            dept={child}
            level={level + 1}
            expandedIds={expandedIds}
            toggleExpand={toggleExpand}
            onEdit={onEdit}
            onAddChild={onAddChild}
            onDelete={onDelete}
          />
        ))}
    </>
  )
}

export function DeptTable({
  deptTree,
  isLoading,
  expandedIds,
  toggleExpand,
  onEdit,
  onAddChild,
  onDelete,
}: DeptTableProps) {
  const { t } = useTranslation()
  return (
    <TooltipProvider>
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="min-w-[220px] text-left">{t("system.dept.fields.deptName")}</TableHead>
            <TableHead className="text-center">{t("system.dept.fields.leader")}</TableHead>
            <TableHead className="text-center">{t("system.dept.fields.phone")}</TableHead>
            <TableHead className="text-center">{t("system.dept.fields.email")}</TableHead>
            <TableHead className="text-center">{t("common.sort")}</TableHead>
            <TableHead className="text-center">{t("common.statusLabel")}</TableHead>
            <TableHead className="text-center">{t("common.operation")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell
                colSpan={7}
                className="text-muted-foreground h-32 text-center"
              >
                {t("common.loading")}
              </TableCell>
            </TableRow>
          ) : deptTree.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={7}
                className="text-muted-foreground h-32 text-center"
              >
                {t("common.noData")}
              </TableCell>
            </TableRow>
          ) : (
            deptTree.map((dept) => (
              <DeptTreeRow
                key={dept.id}
                dept={dept}
                level={0}
                expandedIds={expandedIds}
                toggleExpand={toggleExpand}
                onEdit={onEdit}
                onAddChild={onAddChild}
                onDelete={onDelete}
              />
            ))
          )}
        </TableBody>
      </Table>
    </div>
    </TooltipProvider>
  )
}
