"use client";

import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, RotateCcw, Plus } from "lucide-react";

interface JobSearchForm {
  name: string;
  status: string;
}

interface JobSearchProps {
  searchForm: JobSearchForm;
  setSearchForm: React.Dispatch<React.SetStateAction<JobSearchForm>>;
  onSearch: () => void;
  onReset: () => void;
  onAdd: () => void;
}

export function JobSearch({
  searchForm,
  setSearchForm,
  onSearch,
  onReset,
  onAdd,
}: JobSearchProps) {
  const { t } = useTranslation();

  return (
    <div className="bg-card flex flex-wrap items-center gap-4 rounded-lg border p-4">
      <div className="flex items-center gap-2">
        <span className="shrink-0 text-sm font-medium">
          {t("monitor.job.fields.jobName")}:
        </span>
        <Input
          placeholder={t("monitor.job.placeholder.jobName")}
          value={searchForm.name}
          onChange={(e) =>
            setSearchForm((p) => ({ ...p, name: e.target.value }))
          }
          onKeyDown={(e) => e.key === "Enter" && onSearch()}
          className="h-9 w-40"
        />
      </div>
      <div className="flex items-center gap-2">
        <span className="shrink-0 text-sm font-medium">
          {t("monitor.job.fields.status")}:
        </span>
        <Select
          value={searchForm.status}
          onValueChange={(v: string | null) =>
            setSearchForm((p) => ({ ...p, status: v ?? "all" }))
          }
        >
          <SelectTrigger className="h-9 w-32">
            <SelectValue placeholder={t("common.status.all")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("common.status.all")}</SelectItem>
            <SelectItem value="1">{t("monitor.job.status.1")}</SelectItem>
            <SelectItem value="0">{t("monitor.job.status.0")}</SelectItem>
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
      <div className="ml-auto">
        <Button size="sm" onClick={onAdd} className="h-9">
          <Plus className="mr-1.5 h-4 w-4" />
          {t("monitor.job.addJob")}
        </Button>
      </div>
    </div>
  );
}
