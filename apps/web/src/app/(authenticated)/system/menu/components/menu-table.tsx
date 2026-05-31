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
  Folder,
  FileText,
  MousePointerClick,
  ChevronDown,
  ChevronRight,
  Edit,
  Plus,
  Trash2,
} from "lucide-react"
import type { SysMenu } from "@/types/system"
import { menuTypeKey, statusKey } from "@/lib/i18n-enums"

interface ActionTooltipButtonProps extends React.ComponentPropsWithoutRef<typeof Button> {
  tooltip: string;
  children: React.ReactNode;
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
  );
}

interface MenuTableProps {
  menuTree: SysMenu[]
  isLoading: boolean
  expandedIds: Set<number>
  toggleExpand: (id: number) => void
  onEdit: (menu: SysMenu) => void
  onAddChild: (parentId: number) => void
  onDelete: (menu: SysMenu) => void
}

function MenuTypeIcon({ type }: { type: number }) {
  switch (type) {
    case 1:
      return <Folder className="h-4 w-4 text-amber-500" />
    case 2:
      return <FileText className="h-4 w-4 text-blue-500" />
    case 3:
      return <MousePointerClick className="h-4 w-4 text-purple-500" />
    default:
      return null
  }
}

function MenuTreeRow({
  menu,
  level,
  expandedIds,
  toggleExpand,
  onEdit,
  onAddChild,
  onDelete,
}: {
  menu: SysMenu
  level: number
  expandedIds: Set<number>
  toggleExpand: (id: number) => void
  onEdit: (m: SysMenu) => void
  onAddChild: (parentId: number) => void
  onDelete: (m: SysMenu) => void
}) {
  const { t } = useTranslation()
  const hasChildren = menu.children && menu.children.length > 0
  const isExpanded = expandedIds.has(menu.id)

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
                onClick={() => toggleExpand(menu.id)}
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
            <MenuTypeIcon type={menu.type} />
            <span className="text-sm font-medium">{t(menu.title)}</span>
          </div>
        </TableCell>
        <TableCell className="text-muted-foreground text-sm text-center">
          {menu.name}
        </TableCell>
        <TableCell className="text-center">
          <Badge
            variant={
              menu.type === 1
                ? "default"
                : menu.type === 2
                  ? "secondary"
                  : "outline"
            }
            className="text-xs"
          >
            {t(menuTypeKey(menu.type))}
          </Badge>
        </TableCell>
        <TableCell className="text-muted-foreground text-sm text-center">
          {menu.icon || "-"}
        </TableCell>
        <TableCell className="text-muted-foreground text-sm text-center">
          {menu.path || "-"}
        </TableCell>
        <TableCell className="text-muted-foreground text-sm text-center">
          {menu.permission || "-"}
        </TableCell>
        <TableCell className="text-center text-sm">{menu.sort}</TableCell>
        <TableCell className="text-center">
          <Badge
            variant={menu.status === 1 ? "default" : "destructive"}
            className={`text-xs ${menu.status === 1 ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20" : ""}`}
          >
            {t(statusKey(menu.status))}
          </Badge>
        </TableCell>
        <TableCell className="text-center">
          <div className="flex items-center justify-center gap-1">
            <ActionTooltipButton
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={() => onEdit(menu)}
              tooltip={t("common.actions.edit")}
            >
              <Edit className="h-3.5 w-3.5" />
            </ActionTooltipButton>
            {menu.type !== 3 && (
              <ActionTooltipButton
                variant="ghost"
                size="icon"
                className="h-7 w-7"
                onClick={() => onAddChild(menu.id)}
                tooltip={t("common.actions.add")}
              >
                <Plus className="h-3.5 w-3.5" />
              </ActionTooltipButton>
            )}
            <ActionTooltipButton
              variant="ghost"
              size="icon"
              className="text-destructive h-7 w-7"
              onClick={() => onDelete(menu)}
              tooltip={t("common.actions.delete")}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </ActionTooltipButton>
          </div>
        </TableCell>
      </TableRow>
      {hasChildren &&
        isExpanded &&
        menu.children!.map((child) => (
          <MenuTreeRow
            key={child.id}
            menu={child}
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

export function MenuTable({
  menuTree,
  isLoading,
  expandedIds,
  toggleExpand,
  onEdit,
  onAddChild,
  onDelete,
}: MenuTableProps) {
  const { t } = useTranslation()
  return (
    <TooltipProvider>
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="min-w-[220px] text-left">{t("system.menu.fields.title")}</TableHead>
            <TableHead className="text-center">{t("system.menu.fields.name")}</TableHead>
            <TableHead className="text-center">{t("system.menu.fields.type")}</TableHead>
            <TableHead className="text-center">{t("system.menu.fields.icon")}</TableHead>
            <TableHead className="text-center">{t("system.menu.fields.path")}</TableHead>
            <TableHead className="text-center">{t("system.menu.fields.permission")}</TableHead>
            <TableHead className="text-center">{t("common.sort")}</TableHead>
            <TableHead className="text-center">{t("common.statusLabel")}</TableHead>
            <TableHead className="text-center">{t("common.operation")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {isLoading ? (
            <TableRow>
              <TableCell
                colSpan={9}
                className="text-muted-foreground h-32 text-center"
              >
                {t("common.loading")}
              </TableCell>
            </TableRow>
          ) : menuTree.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={9}
                className="text-muted-foreground h-32 text-center"
              >
                {t("common.noData")}
              </TableCell>
            </TableRow>
          ) : (
            menuTree.map((menu) => (
              <MenuTreeRow
                key={menu.id}
                menu={menu}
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
