"use client"

import { useTranslation } from "react-i18next"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Search, RotateCcw } from "lucide-react"

interface OnlineSearchProps {
  searchForm: { username: string; ipaddr: string }
  setSearchForm: React.Dispatch<
    React.SetStateAction<{ username: string; ipaddr: string }>
  >
  onSearch: () => void
  onReset: () => void
}

export function OnlineSearch({
  searchForm,
  setSearchForm,
  onSearch,
  onReset,
}: OnlineSearchProps) {
  const { t } = useTranslation()
  return (
    <div className="bg-card flex flex-wrap items-center gap-4 rounded-lg border p-4">
      <div className="flex items-center gap-2">
        <span className="shrink-0 text-sm font-medium">
          {t("monitor.online.fields.username")}:
        </span>
        <Input
          placeholder={t("common.inputPlaceholder")}
          value={searchForm.username}
          onChange={(e) =>
            setSearchForm((p) => ({ ...p, username: e.target.value }))
          }
          onKeyDown={(e) => e.key === "Enter" && onSearch()}
          className="h-9 w-40"
        />
      </div>
      <div className="flex items-center gap-2">
        <span className="shrink-0 text-sm font-medium">
          {t("monitor.online.fields.ipaddr")}:
        </span>
        <Input
          placeholder={t("common.inputPlaceholder")}
          value={searchForm.ipaddr}
          onChange={(e) =>
            setSearchForm((p) => ({ ...p, ipaddr: e.target.value }))
          }
          onKeyDown={(e) => e.key === "Enter" && onSearch()}
          className="h-9 w-40"
        />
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
