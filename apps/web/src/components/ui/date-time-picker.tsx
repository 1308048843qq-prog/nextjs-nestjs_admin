"use client";

import * as React from "react";
import dayjs from "dayjs";
import { Calendar as CalendarIcon, Clock } from "lucide-react";
import { useTranslation } from "react-i18next";
import { enUS, fr, ja, ru, vi, zhCN } from "react-day-picker/locale";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";

const calendarLocales = {
  en: enUS,
  zh: zhCN,
  fr,
  ru,
  ja,
  vi,
} as const;

interface DateTimePickerProps {
  value?: string;
  onChange?: (val: string) => void;
  placeholder?: string;
  className?: string;
}

export function DateTimePicker({
  value,
  onChange,
  placeholder,
  className,
}: DateTimePickerProps) {
  const { t, i18n } = useTranslation();
  const [open, setOpen] = React.useState(false);

  const calendarLocale =
    calendarLocales[i18n.language as keyof typeof calendarLocales] ?? enUS;

  // 解析值
  const initialDate = React.useMemo(() => {
    if (!value) return undefined;
    const d = new Date(value);
    return isNaN(d.getTime()) ? undefined : d;
  }, [value]);

  const [selectedDate, setSelectedDate] = React.useState<Date | undefined>(
    initialDate
  );

  React.useEffect(() => {
    setSelectedDate(initialDate);
  }, [initialDate]);

  const hour = selectedDate ? selectedDate.getHours() : 0;
  const minute = selectedDate ? selectedDate.getMinutes() : 0;

  const hours = Array.from({ length: 24 }, (_, i) => i);
  const minutes = Array.from({ length: 60 }, (_, i) => i);

  const handleDaySelect = (date: Date | undefined) => {
    if (!date) return;
    const newDate = new Date(date);
    newDate.setHours(hour);
    newDate.setMinutes(minute);
    newDate.setSeconds(0);
    setSelectedDate(newDate);
    
    const formatted = dayjs(newDate).format("YYYY-MM-DD[T]HH:mm");
    onChange?.(formatted);
  };

  const handleTimeChange = (type: "hour" | "minute", val: number) => {
    const baseDate = selectedDate ? new Date(selectedDate) : new Date();
    if (type === "hour") {
      baseDate.setHours(val);
    } else {
      baseDate.setMinutes(val);
    }
    baseDate.setSeconds(0);
    setSelectedDate(baseDate);
    
    const formatted = dayjs(baseDate).format("YYYY-MM-DD[T]HH:mm");
    onChange?.(formatted);
  };

  return (
    <Popover open={open} onOpenChange={setOpen} modal={false}>
      <PopoverTrigger
        render={
          <Button
            variant="outline"
            className={cn(
              "w-full justify-start text-left font-normal h-9 px-3 border-border bg-background hover:bg-muted/50 transition-colors",
              !value && "text-muted-foreground",
              className
            )}
          />
        }
      >
        <CalendarIcon className="mr-2 h-4 w-4 text-muted-foreground shrink-0" />
        <span className="truncate">
          {value && selectedDate
            ? dayjs(selectedDate).format("YYYY-MM-DD HH:mm")
            : placeholder || t("common.selectPlaceholder")}
        </span>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0 flex flex-row border border-border shadow-md rounded-xl bg-background z-50" align="start">
        {/* 日期选择 */}
        <div className="border-r border-border p-1">
          <Calendar
            mode="single"
            selected={selectedDate}
            onSelect={handleDaySelect}
            locale={calendarLocale}
          />
        </div>
        {/* 时间选择列 */}
        <div className="flex flex-row h-[280px] p-2 bg-muted/20">
          <div className="flex flex-col items-center px-1">
            <span className="text-[10px] font-medium text-muted-foreground mb-1 select-none flex items-center gap-0.5"><Clock className="size-2.5" />{t("common.hour")}</span>
            <ScrollArea className="h-[240px] w-12 border rounded-md bg-background [&_[data-slot=scroll-area-scrollbar]]:hidden">
              <div className="flex flex-col p-1 gap-0.5">
                {hours.map((h) => (
                  <Button
                    key={h}
                    variant={hour === h ? "default" : "ghost"}
                    size="sm"
                    className={cn(
                      "h-7 w-full text-xs p-0 font-mono rounded",
                      hour === h && "bg-primary text-primary-foreground font-semibold"
                    )}
                    onClick={() => handleTimeChange("hour", h)}
                  >
                    {String(h).padStart(2, "0")}
                  </Button>
                ))}
              </div>
            </ScrollArea>
          </div>
          <div className="flex flex-col items-center px-1 border-l border-border/50">
            <span className="text-[10px] font-medium text-muted-foreground mb-1 select-none flex items-center gap-0.5"><Clock className="size-2.5" />{t("common.minute")}</span>
            <ScrollArea className="h-[240px] w-12 border rounded-md bg-background [&_[data-slot=scroll-area-scrollbar]]:hidden">
              <div className="flex flex-col p-1 gap-0.5">
                {minutes.map((m) => (
                  <Button
                    key={m}
                    variant={minute === m ? "default" : "ghost"}
                    size="sm"
                    className={cn(
                      "h-7 w-full text-xs p-0 font-mono rounded",
                      minute === m && "bg-primary text-primary-foreground font-semibold"
                    )}
                    onClick={() => handleTimeChange("minute", m)}
                  >
                    {String(m).padStart(2, "0")}
                  </Button>
                ))}
              </div>
            </ScrollArea>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
