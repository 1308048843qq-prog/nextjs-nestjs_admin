"use client"

import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Search, RotateCcw } from "lucide-react"
import { useDict } from "@/hooks/use-dict"

export interface ProjectSearchForm {
  name: string
  projectNo: string
  status: string
  priority: string
}

interface ProjectSearchProps {
  searchForm: ProjectSearchForm
  setSearchForm: React.Dispatch<React.SetStateAction<ProjectSearchForm>>
  onSearch: () => void
  onReset: () => void
}

export function ProjectSearch({
  searchForm,
  setSearchForm,
  onSearch,
  onReset,
}: ProjectSearchProps) {
  const { t } = useTranslation()
  const { dict: statusDict } = useDict("project_status")
  const { dict: priorityDict } = useDict("project_priority")

  return (
    <div className="bg-card flex flex-wrap items-center gap-4 rounded-lg border p-4">
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium shrink-0">{t("project.fields.name")}:</span>
        <Input
          placeholder={t("project.placeholder.name")}
          value={searchForm.name}
          onChange={(e) => setSearchForm((p) => ({ ...p, name: e.target.value }))}
          onKeyDown={(e) => e.key === "Enter" && onSearch()}
          className="h-9 w-40"
        />
      </div>
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium shrink-0">{t("project.fields.projectNo")}:</span>
        <Input
          placeholder={t("common.inputPlaceholder")}
          value={searchForm.projectNo}
          onChange={(e) => setSearchForm((p) => ({ ...p, projectNo: e.target.value }))}
          onKeyDown={(e) => e.key === "Enter" && onSearch()}
          className="h-9 w-40"
        />
      </div>
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium shrink-0">{t("project.fields.status")}:</span>
        <Select
          value={searchForm.status}
          onValueChange={(v: string | null) =>
            setSearchForm((p) => ({ ...p, status: v ?? "" }))
          }
        >
          <SelectTrigger className="h-9 w-32">
            <SelectValue placeholder={t("common.status.all")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("common.status.all")}</SelectItem>
            {statusDict.map((d) => (
              <SelectItem key={d.dictValue} value={d.dictValue}>
                {t(d.dictLabel)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium shrink-0">{t("project.fields.priority")}:</span>
        <Select
          value={searchForm.priority}
          onValueChange={(v: string | null) =>
            setSearchForm((p) => ({ ...p, priority: v ?? "" }))
          }
        >
          <SelectTrigger className="h-9 w-32">
            <SelectValue placeholder={t("common.status.all")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("common.status.all")}</SelectItem>
            {priorityDict.map((d) => (
              <SelectItem key={d.dictValue} value={d.dictValue}>
                {t(d.dictLabel)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex items-center gap-2">
        <Button size="sm" onClick={onSearch} className="h-9">
          <Search className="mr-1 h-3.5 w-3.5" />
          {t("common.actions.search")}
        </Button>
        <Button size="sm" variant="outline" onClick={onReset} className="h-9">
          <RotateCcw className="mr-1 h-3.5 w-3.5" />
          {t("common.actions.reset")}
        </Button>
      </div>
    </div>
  )
}
