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

interface DictTypeSearchProps {
  searchForm: {
    name: string
    type: string
    status: string
  }
  setSearchForm: React.Dispatch<React.SetStateAction<{
    name: string
    type: string
    status: string
  }>>
  onSearch: () => void
  onReset: () => void
}

export function DictTypeSearch({
  searchForm,
  setSearchForm,
  onSearch,
  onReset,
}: DictTypeSearchProps) {
  const { t } = useTranslation()
  return (
    <div className="bg-card flex flex-wrap items-center gap-4 rounded-lg border p-4">
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium shrink-0">{t("system.dict.type.fields.dictName")}:</span>
        <Input
          placeholder={t("common.inputPlaceholder")}
          value={searchForm.name}
          onChange={(e) =>
            setSearchForm((p) => ({ ...p, name: e.target.value }))
          }
          onKeyDown={(e) => e.key === "Enter" && onSearch()}
          className="h-9 w-40"
        />
      </div>
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium shrink-0">{t("system.dict.type.fields.dictType")}:</span>
        <Input
          placeholder={t("common.inputPlaceholder")}
          value={searchForm.type}
          onChange={(e) =>
            setSearchForm((p) => ({ ...p, type: e.target.value }))
          }
          onKeyDown={(e) => e.key === "Enter" && onSearch()}
          className="h-9 w-40"
        />
      </div>
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium shrink-0">{t("common.statusLabel")}:</span>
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
            <SelectItem value="1">{t("common.status.normal")}</SelectItem>
            <SelectItem value="0">{t("common.status.disabled")}</SelectItem>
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
