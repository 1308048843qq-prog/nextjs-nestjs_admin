"use client";

import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Wand2, Clock, CheckCircle2, Sparkles } from "lucide-react";

interface CronHelperProps {
  onSelect: (cron: string) => void;
  currentValue: string;
}

type TaskType = "second" | "minute" | "daily" | "weekly";

export function CronHelper({ onSelect, currentValue }: CronHelperProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<TaskType>("second");
  
  // 各模式下的基础配置状态
  const [secondInterval, setSecondInterval] = useState("10");
  const [minuteInterval, setMinuteInterval] = useState("5");
  
  const [dailyHour, setDailyHour] = useState("09");
  const [dailyMinute, setDailyMinute] = useState("30");
  const [dailySecond, setDailySecond] = useState("0");
  
  const [weeklyDay, setWeeklyDay] = useState("2"); // 默认周一 (在 Quartz / BullMQ 中，1 是周日，2 是周一，以此类推)
  const [weeklyHour, setWeeklyHour] = useState("10");
  const [weeklyMinute, setWeeklyMinute] = useState("00");

  const [generatedCron, setGeneratedCron] = useState("");

  // 【核心高阶升级】：当侧边栏被二次打开时，自动智能反解 (Parse) 输入框中已有的 Cron 表达式，实现数据回显双向绑定
  useEffect(() => {
    if (open && currentValue) {
      const parts = currentValue.trim().split(/\s+/);
      if (parts.length >= 6) {
        const [sec, min, hour, day, month, week] = parts;

        // 1. 尝试解构并回显“每隔秒”模式
        if ((sec.startsWith("0/") || sec.startsWith("*/")) && min === "*" && hour === "*" && day === "*" && month === "*" && week === "*") {
          const interval = sec.split("/")[1];
          if (["5", "10", "15", "20", "30"].includes(interval)) {
            setSecondInterval(interval);
          }
          setActiveTab("second");
          return;
        }

        // 2. 尝试解构并回显“每隔分”模式
        if (sec === "0" && (min.startsWith("0/") || min.startsWith("*/")) && hour === "*" && day === "*" && month === "*" && week === "*") {
          const interval = min.split("/")[1];
          if (["1", "2", "5", "10", "15", "30"].includes(interval)) {
            setMinuteInterval(interval);
          }
          setActiveTab("minute");
          return;
        }

        // 3. 尝试解构并回显“每日定时”模式
        if (day === "*" && month === "*" && week === "*") {
          const secNum = parseInt(sec, 10);
          const minNum = parseInt(min, 10);
          const hourNum = parseInt(hour, 10);
          
          if (!isNaN(secNum) && !isNaN(minNum) && !isNaN(hourNum)) {
            setDailySecond(secNum.toString());
            setDailyHour(hourNum.toString().padStart(2, "0"));
            setDailyMinute(minNum.toString().padStart(2, "0"));
            setActiveTab("daily");
            return;
          }
        }

        // 4. 尝试解构并回显“每周定时”模式
        if (day === "*" && month === "*") {
          const minNum = parseInt(min, 10);
          const hourNum = parseInt(hour, 10);
          const weekNum = parseInt(week, 10);

          if (!isNaN(minNum) && !isNaN(hourNum) && !isNaN(weekNum) && weekNum >= 1 && weekNum <= 7) {
            setWeeklyDay(weekNum.toString());
            setWeeklyHour(hourNum.toString().padStart(2, "0"));
            setWeeklyMinute(minNum.toString().padStart(2, "0"));
            setActiveTab("weekly");
            return;
          }
        }
      }
    }
  }, [open, currentValue]);

  // 实时根据所选配置组合并生成标准的 6 字段 Cron 表达式
  useEffect(() => {
    let cron = "";
    if (activeTab === "second") {
      cron = `0/${secondInterval} * * * * *`;
    } else if (activeTab === "minute") {
      cron = `0 0/${minuteInterval} * * * *`;
    } else if (activeTab === "daily") {
      cron = `${dailySecond} ${parseInt(dailyMinute, 10)} ${parseInt(dailyHour, 10)} * * *`;
    } else if (activeTab === "weekly") {
      cron = `0 ${parseInt(weeklyMinute, 10)} ${parseInt(weeklyHour, 10)} * * ${weeklyDay}`;
    }
    setGeneratedCron(cron);
  }, [
    activeTab,
    secondInterval,
    minuteInterval,
    dailyHour,
    dailyMinute,
    dailySecond,
    weeklyDay,
    weeklyHour,
    weeklyMinute,
  ]);

  const handleApply = () => {
    onSelect(generatedCron);
    setOpen(false);
  };

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-9 px-3 gap-1.5 shrink-0 hover:bg-primary/5 hover:text-primary transition-all border-dashed"
          >
            <Wand2 className="h-3.5 w-3.5 text-primary" />
            <span>{t("monitor.job.cronHelper.triggerBtn")}</span>
          </Button>
        }
      />
      <SheetContent 
        side="right" 
        className="w-full sm:max-w-[420px] flex flex-col h-full bg-popover overflow-y-auto"
      >
        <SheetHeader className="pb-3 border-b">
          <SheetTitle className="flex items-center gap-2 text-lg font-bold">
            <Wand2 className="h-5 w-5 text-primary" />
            {t("monitor.job.cronHelper.title")}
          </SheetTitle>
          <span className="text-muted-foreground text-xs leading-normal block pt-1">
            {t("monitor.job.cronHelper.desc")}
          </span>
        </SheetHeader>

        <div className="flex-1 py-4 space-y-5">
          <Tabs
            value={activeTab}
            onValueChange={(val) => setActiveTab(val as TaskType)}
            className="w-full"
          >
            {/* 顶层切换常见的四种模式 - 统一对齐 420px 宽度以防文字挤压 */}
            <TabsList className="grid w-full grid-cols-4 h-9 p-0.5 bg-muted/60 rounded-xl mb-4">
              <TabsTrigger value="second" className="rounded-lg py-1 text-xs font-medium">
                {t("monitor.job.cronHelper.tabs.second")}
              </TabsTrigger>
              <TabsTrigger value="minute" className="rounded-lg py-1 text-xs font-medium">
                {t("monitor.job.cronHelper.tabs.minute")}
              </TabsTrigger>
              <TabsTrigger value="daily" className="rounded-lg py-1 text-xs font-medium">
                {t("monitor.job.cronHelper.tabs.daily")}
              </TabsTrigger>
              <TabsTrigger value="weekly" className="rounded-lg py-1 text-xs font-medium">
                {t("monitor.job.cronHelper.tabs.weekly")}
              </TabsTrigger>
            </TabsList>

            {/* 模式一：每隔秒执行 */}
            <TabsContent value="second" className="space-y-4 pt-1 focus-visible:outline-none">
              <div className="bg-muted/30 border rounded-xl p-4 flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium shrink-0">
                    {t("monitor.job.cronHelper.fields.frequency")}
                  </span>
                  <div className="flex items-center gap-2 flex-1">
                    <span className="text-sm text-muted-foreground shrink-0">
                      {t("monitor.job.cronHelper.texts.every")}
                    </span>
                    <Select 
                      value={secondInterval} 
                      onValueChange={(val) => setSecondInterval(val ?? "10")}
                    >
                      <SelectTrigger className="h-9 flex-1 bg-background">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="5">5 {t("monitor.job.cronHelper.units.second")}</SelectItem>
                        <SelectItem value="10">10 {t("monitor.job.cronHelper.units.second")}</SelectItem>
                        <SelectItem value="15">15 {t("monitor.job.cronHelper.units.second")}</SelectItem>
                        <SelectItem value="20">20 {t("monitor.job.cronHelper.units.second")}</SelectItem>
                        <SelectItem value="30">30 {t("monitor.job.cronHelper.units.second")}</SelectItem>
                      </SelectContent>
                    </Select>
                    <span className="text-sm text-muted-foreground shrink-0">
                      {t("monitor.job.cronHelper.texts.execute")}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground leading-normal flex items-start gap-1.5 pt-1 border-t border-muted/50">
                  <Sparkles className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                  <span>{t("monitor.job.cronHelper.hints.second")}</span>
                </p>
              </div>
            </TabsContent>

            {/* 模式二：每隔分执行 */}
            <TabsContent value="minute" className="space-y-4 pt-1 focus-visible:outline-none">
              <div className="bg-muted/30 border rounded-xl p-4 flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium shrink-0">
                    {t("monitor.job.cronHelper.fields.frequency")}
                  </span>
                  <div className="flex items-center gap-2 flex-1">
                    <span className="text-sm text-muted-foreground shrink-0">
                      {t("monitor.job.cronHelper.texts.every")}
                    </span>
                    <Select 
                      value={minuteInterval} 
                      onValueChange={(val) => setMinuteInterval(val ?? "5")}
                    >
                      <SelectTrigger className="h-9 flex-1 bg-background">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1 {t("monitor.job.cronHelper.units.minute")}</SelectItem>
                        <SelectItem value="2">2 {t("monitor.job.cronHelper.units.minute")}</SelectItem>
                        <SelectItem value="5">5 {t("monitor.job.cronHelper.units.minute")}</SelectItem>
                        <SelectItem value="10">10 {t("monitor.job.cronHelper.units.minute")}</SelectItem>
                        <SelectItem value="15">15 {t("monitor.job.cronHelper.units.minute")}</SelectItem>
                        <SelectItem value="30">30 {t("monitor.job.cronHelper.units.minute")}</SelectItem>
                      </SelectContent>
                    </Select>
                    <span className="text-sm text-muted-foreground shrink-0">
                      {t("monitor.job.cronHelper.texts.execute")}
                    </span>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground leading-normal flex items-start gap-1.5 pt-1 border-t border-muted/50">
                  <Sparkles className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                  <span>{t("monitor.job.cronHelper.hints.minute")}</span>
                </p>
              </div>
            </TabsContent>

            {/* 模式三：每日定时 */}
            <TabsContent value="daily" className="space-y-4 pt-1 focus-visible:outline-none">
              <div className="bg-muted/30 border rounded-xl p-4 flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium shrink-0">
                    {t("monitor.job.cronHelper.fields.time")}
                  </span>
                  <div className="flex items-center gap-2 flex-1">
                    <span className="text-sm text-muted-foreground shrink-0">
                      {t("monitor.job.cronHelper.texts.dailyEvery")}
                    </span>
                    {/* 拉宽 Select 宽度至 w-24 并加宽 gap，彻底解决“时/分”文字被强行挤扁遮住的 Bug */}
                    <Select 
                      value={dailyHour} 
                      onValueChange={(val) => setDailyHour(val ?? "09")}
                    >
                      <SelectTrigger className="h-9 w-24 bg-background">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Array.from({ length: 24 }).map((_, i) => {
                          const h = i.toString().padStart(2, "0");
                          return <SelectItem key={h} value={h}>{h} {t("monitor.job.cronHelper.units.hour")}</SelectItem>;
                        })}
                      </SelectContent>
                    </Select>
                    <Select 
                      value={dailyMinute} 
                      onValueChange={(val) => setDailyMinute(val ?? "30")}
                    >
                      <SelectTrigger className="h-9 w-24 bg-background">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Array.from({ length: 60 }).map((_, i) => {
                          const m = i.toString().padStart(2, "0");
                          return <SelectItem key={m} value={m}>{m} {t("monitor.job.cronHelper.units.minute")}</SelectItem>;
                        })}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground leading-normal flex items-start gap-1.5 pt-1 border-t border-muted/50">
                  <Sparkles className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                  <span>{t("monitor.job.cronHelper.hints.daily")}</span>
                </p>
              </div>
            </TabsContent>

            {/* 模式四：每周定时 */}
            <TabsContent value="weekly" className="space-y-4 pt-1 focus-visible:outline-none">
              <div className="bg-muted/30 border rounded-xl p-4 flex flex-col gap-3">
                <div className="flex flex-col gap-3.5">
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium shrink-0">
                      {t("monitor.job.cronHelper.fields.dayOfWeek")}
                    </span>
                    <Select 
                      value={weeklyDay} 
                      onValueChange={(val) => setWeeklyDay(val ?? "2")}
                    >
                      <SelectTrigger className="h-9 flex-1 bg-background">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="2">{t("monitor.job.cronHelper.weekdays.2")}</SelectItem>
                        <SelectItem value="3">{t("monitor.job.cronHelper.weekdays.3")}</SelectItem>
                        <SelectItem value="4">{t("monitor.job.cronHelper.weekdays.4")}</SelectItem>
                        <SelectItem value="5">{t("monitor.job.cronHelper.weekdays.5")}</SelectItem>
                        <SelectItem value="6">{t("monitor.job.cronHelper.weekdays.6")}</SelectItem>
                        <SelectItem value="7">{t("monitor.job.cronHelper.weekdays.7")}</SelectItem>
                        <SelectItem value="1">{t("monitor.job.cronHelper.weekdays.1")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium shrink-0">
                      {t("monitor.job.cronHelper.fields.specificTime")}
                    </span>
                    <div className="flex items-center gap-2 flex-1">
                      {/* 拉宽 Select 宽度至 w-24 并加宽 gap，彻底解决“时/分”文字被强行挤扁遮住的 Bug */}
                      <Select 
                        value={weeklyHour} 
                        onValueChange={(val) => setWeeklyHour(val ?? "10")}
                      >
                        <SelectTrigger className="h-9 w-24 bg-background">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Array.from({ length: 24 }).map((_, i) => {
                            const h = i.toString().padStart(2, "0");
                            return <SelectItem key={h} value={h}>{h} {t("monitor.job.cronHelper.units.hour")}</SelectItem>;
                          })}
                        </SelectContent>
                      </Select>
                      <Select 
                        value={weeklyMinute} 
                        onValueChange={(val) => setWeeklyMinute(val ?? "00")}
                      >
                        <SelectTrigger className="h-9 w-24 bg-background">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {Array.from({ length: 60 }).map((_, i) => {
                            const m = i.toString().padStart(2, "0");
                            return <SelectItem key={m} value={m}>{m} {t("monitor.job.cronHelper.units.minute")}</SelectItem>;
                          })}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground leading-normal flex items-start gap-1.5 pt-1 border-t border-muted/50">
                  <Sparkles className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                  <span>{t("monitor.job.cronHelper.hints.weekly")}</span>
                </p>
              </div>
            </TabsContent>
          </Tabs>

          {/* 生成表达式预览展示 */}
          <div className="border border-primary/20 rounded-xl bg-primary/[0.02] p-4 space-y-2 relative overflow-hidden">
            <div className="absolute right-3 top-3 opacity-10">
              <Clock className="h-10 w-10 text-primary" />
            </div>
            <div className="text-[10px] uppercase font-bold tracking-wider text-primary/70">
              {t("monitor.job.cronHelper.resultTitle")}
            </div>
            <div className="flex items-center gap-2 pt-1">
              <code className="px-2 py-0.5 bg-background rounded border text-sm font-mono font-bold text-foreground">
                {generatedCron}
              </code>
            </div>
            <div className="text-[10px] text-muted-foreground pt-1 flex items-center gap-1 leading-normal">
              <CheckCircle2 className="h-3 w-3 text-emerald-500 shrink-0" />
              <span>{t("monitor.job.cronHelper.syntaxPass")}</span>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t pt-4 mt-auto">
          <Button variant="outline" size="sm" onClick={() => setOpen(false)}>
            {t("common.actions.cancel")}
          </Button>
          <Button size="sm" className="gap-1.5" onClick={handleApply}>
            <span>{t("common.actions.confirm")}</span>
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
