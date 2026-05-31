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

interface SearchBarProps {
  searchForm: {
    username: string
    phone: string
    status: string
  }
  setSearchForm: React.Dispatch<React.SetStateAction<{
    username: string
    phone: string
    status: string
  }>>
  onSearch: () => void
  onReset: () => void
}

export function SearchBar({
  searchForm,
  setSearchForm,
  onSearch,
  onReset,
}: SearchBarProps) {
  const { t } = useTranslation()

  return (
    <div className="bg-card flex flex-wrap items-center gap-4 rounded-lg border p-4">
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium shrink-0">{t("system.user.fields.username")}:</span>
        <Input
          placeholder={t("system.user.placeholder.username")}
          value={searchForm.username}
          onChange={(e) =>
            setSearchForm((p) => ({ ...p, username: e.target.value }))
          }
          onKeyDown={(e) => e.key === "Enter" && onSearch()}
          className="h-9 w-40"
        />
      </div>
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium shrink-0">{t("system.user.fields.phone")}:</span>
        <Input
          placeholder={t("system.user.placeholder.phone")}
          value={searchForm.phone}
          onChange={(e) =>
            setSearchForm((p) => ({ ...p, phone: e.target.value }))
          }
          onKeyDown={(e) => e.key === "Enter" && onSearch()}
          className="h-9 w-40"
        />
      </div>
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium shrink-0">{t("common.statusLabel")}:</span>
        <Select
          value={searchForm.status}
          onValueChange={(v) =>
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
