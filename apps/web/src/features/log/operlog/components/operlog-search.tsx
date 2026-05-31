"use client";

import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, RotateCcw } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface OperLogSearchProps {
  title: string;
  setTitle: (val: string) => void;
  operName: string;
  setOperName: (val: string) => void;
  status: string;
  setStatus: (val: string) => void;
  onSearch: () => void;
  onReset: () => void;
}

export function OperLogSearch({
  title,
  setTitle,
  operName,
  setOperName,
  status,
  setStatus,
  onSearch,
  onReset,
}: OperLogSearchProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-wrap gap-4 items-center bg-card p-4 rounded-lg border">
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium shrink-0">
          {t("monitor.operLog.fields.title")}:
        </span>
        <Input
          placeholder={t("common.inputPlaceholder")}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-40 h-9"
        />
      </div>
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium shrink-0">
          {t("monitor.operLog.fields.operName")}:
        </span>
        <Input
          placeholder={t("common.inputPlaceholder")}
          value={operName}
          onChange={(e) => setOperName(e.target.value)}
          className="w-40 h-9"
        />
      </div>
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium shrink-0">
          {t("monitor.operLog.fields.status")}:
        </span>
        <Select value={status} onValueChange={(val) => setStatus(val ?? "all")}>
          <SelectTrigger className="w-32 h-9">
            <SelectValue placeholder={t("common.status.all")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("common.status.all")}</SelectItem>
            <SelectItem value="0">{t("monitor.operLog.statusOk")}</SelectItem>
            <SelectItem value="1">{t("monitor.operLog.statusFail")}</SelectItem>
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
  );
}
