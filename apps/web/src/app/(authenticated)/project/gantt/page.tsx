"use client"

import { useMemo, useState, useEffect } from "react"
import { useTranslation } from "react-i18next"
import { useQuery } from "@tanstack/react-query"
import { projectApi, projectTaskApi } from "@/lib/api"
import { useCurrentPageMeta } from "@/hooks/use-current-page-meta"
import { SectionPageLayout } from "@/components/layout/components/section-page-layout"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Layers, Minus, Diamond } from "lucide-react"
import type { Project, ProjectTask } from "@/types/project"

interface GanttRow {
  task: ProjectTask
  depth: number
  start: number | null
  end: number | null
}

const DAY = 86400000

function parseTime(v?: string | null): number | null {
  if (!v) return null
  const t = new Date(v).getTime()
  return Number.isNaN(t) ? null : t
}

// 递归求节点（含子孙）的时间范围；任务组无自身日期时由子孙汇总
function rangeOf(task: ProjectTask): { start: number | null; end: number | null } {
  let start = parseTime(task.planStart)
  let end = parseTime(task.dueDate)
  for (const child of task.children ?? []) {
    const r = rangeOf(child)
    if (r.start != null) start = start == null ? r.start : Math.min(start, r.start)
    if (r.end != null) end = end == null ? r.end : Math.max(end, r.end)
  }
  return { start, end }
}

function flatten(tasks: ProjectTask[], depth: number, acc: GanttRow[]) {
  for (const task of tasks) {
    const r = rangeOf(task)
    acc.push({ task, depth, start: r.start, end: r.end })
    if (task.children?.length) flatten(task.children, depth + 1, acc)
  }
  return acc
}

export default function ProjectGanttPage() {
  const { t } = useTranslation()
  const { icon: PageIcon, title: pageTitle } = useCurrentPageMeta()
  const [projectId, setProjectId] = useState<number | null>(null)

  const { data: projectResult } = useQuery({
    queryKey: ["gantt-projects"],
    queryFn: () => projectApi.list({ page: 1, pageSize: 200 }),
  })
  const projects: Project[] = useMemo(() => projectResult?.items || [], [projectResult])

  useEffect(() => {
    if (projectId == null && projects.length) setProjectId(projects[0].id)
  }, [projects, projectId])

  const { data: tree = [] } = useQuery<ProjectTask[]>({
    queryKey: ["gantt-tree", projectId],
    queryFn: () => projectTaskApi.gantt(projectId as number),
    enabled: projectId != null,
  })

  const rows = useMemo(() => flatten(tree, 0, []), [tree])

  // 时间轴范围（按天对齐），用于百分比定位
  const { min, span, ticks } = useMemo(() => {
    const starts = rows.map((r) => r.start).filter((v): v is number => v != null)
    const ends = rows.map((r) => r.end).filter((v): v is number => v != null)
    if (!starts.length && !ends.length) return { min: 0, span: 0, ticks: [] as number[] }
    const lo = Math.min(...starts, ...ends)
    const hi = Math.max(...starts, ...ends)
    const minDay = Math.floor(lo / DAY) * DAY
    const maxDay = Math.ceil(hi / DAY) * DAY
    const total = Math.max(maxDay - minDay, DAY)
    // 生成约 6 个时间刻度
    const tickCount = 6
    const step = Math.max(Math.ceil(total / tickCount / DAY) * DAY, DAY)
    const arr: number[] = []
    for (let tms = minDay; tms <= maxDay; tms += step) arr.push(tms)
    return { min: minDay, span: total, ticks: arr }
  }, [rows])

  const pct = (ms: number) => (span ? ((ms - min) / span) * 100 : 0)
  const fmt = (ms: number) =>
    new Date(ms).toLocaleDateString("zh-CN", { month: "2-digit", day: "2-digit" })

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title icon={PageIcon}>{pageTitle}</SectionPageLayout.Title>
      <SectionPageLayout.Content>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">{t("project.fields.projectName")}:</span>
            <Select
              value={projectId != null ? String(projectId) : ""}
              onValueChange={(v: string | null) => setProjectId(v ? Number(v) : null)}
            >
              <SelectTrigger className="h-9 w-64">
                <SelectValue placeholder={t("project.gantt.selectProject")} />
              </SelectTrigger>
              <SelectContent>
                {projects.map((p) => (
                  <SelectItem key={p.id} value={String(p.id)}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="text-muted-foreground flex items-center gap-4 text-xs">
            <span className="flex items-center gap-1.5">
              <Layers className="size-3.5 text-violet-600" /> {t("project.gantt.taskGroup")}
            </span>
            <span className="flex items-center gap-1.5">
              <Minus className="size-3.5 text-blue-600" /> {t("project.gantt.task")}
            </span>
            <span className="flex items-center gap-1.5">
              <Diamond className="size-3.5 text-amber-600" /> {t("project.gantt.milestone")}
            </span>
          </div>
        </div>

        <div className="bg-card overflow-hidden rounded-lg border">
          {/* 表头：左侧任务列 + 右侧时间刻度 */}
          <div className="bg-muted/40 flex border-b text-xs font-medium">
            <div className="w-72 shrink-0 px-3 py-2">{t("project.fields.taskTitle")}</div>
            <div className="relative flex-1 py-2">
              {span ? (
                ticks.map((tms) => (
                  <span
                    key={tms}
                    className="text-muted-foreground absolute -translate-x-1/2"
                    style={{ left: `${pct(tms)}%` }}
                  >
                    {fmt(tms)}
                  </span>
                ))
              ) : (
                <span className="text-muted-foreground px-3">{t("project.gantt.timeline")}</span>
              )}
            </div>
          </div>

          {rows.length ? (
            rows.map(({ task, depth, start, end }) => (
              <div key={task.id} className="hover:bg-muted/30 flex items-center border-b last:border-b-0">
                <div
                  className="flex w-72 shrink-0 items-center gap-2 px-3 py-2.5 text-sm"
                  style={{ paddingLeft: `${depth * 16 + 12}px` }}
                >
                  {task.taskType === 1 ? (
                    <Layers className="size-3.5 shrink-0 text-violet-600" />
                  ) : task.taskType === 3 ? (
                    <Diamond className="size-3.5 shrink-0 text-amber-600" />
                  ) : (
                    <Minus className="size-3.5 shrink-0 text-blue-600" />
                  )}
                  <span className={task.taskType === 1 ? "font-semibold" : ""}>{task.title}</span>
                </div>
                <div className="relative h-9 flex-1">
                  {span > 0 && <GanttBar task={task} start={start} end={end} pct={pct} t={t} />}
                </div>
              </div>
            ))
          ) : (
            <div className="text-muted-foreground flex h-24 items-center justify-center text-sm">
              {projectId == null ? t("project.gantt.selectProject") : t("project.gantt.noTasks")}
            </div>
          )}
        </div>
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}

function GanttBar({
  task,
  start,
  end,
  pct,
  t,
}: {
  task: ProjectTask
  start: number | null
  end: number | null
  pct: (ms: number) => number
  t: (k: string) => string
}) {
  // 里程碑：单点（菱形）定位在 dueDate（或 end）
  if (task.taskType === 3) {
    const at = end ?? start
    if (at == null) return null
    return (
      <span
        className="absolute top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-[2px] bg-amber-500 ring-2 ring-amber-200"
        style={{ left: `${pct(at)}%` }}
        title={new Date(at).toLocaleDateString("zh-CN")}
      />
    )
  }

  if (start == null && end == null) {
    return (
      <span className="text-muted-foreground absolute top-1/2 left-3 -translate-y-1/2 text-xs">
        {t("project.gantt.noPlan")}
      </span>
    )
  }

  const s = start ?? end!
  const e = end ?? start!
  const left = pct(Math.min(s, e))
  const width = Math.max(pct(Math.max(s, e)) - left, 1)
  const isGroup = task.taskType === 1

  return (
    <span
      className={`absolute top-1/2 -translate-y-1/2 rounded ${
        isGroup ? "h-2.5 bg-violet-500/80" : "h-4 bg-blue-500/80"
      }`}
      style={{ left: `${left}%`, width: `${width}%` }}
      title={`${new Date(s).toLocaleDateString("zh-CN")} ~ ${new Date(e).toLocaleDateString("zh-CN")}`}
    >
      {!isGroup && task.progress > 0 && (
        <span
          className="block h-full rounded bg-blue-600"
          style={{ width: `${Math.min(task.progress, 100)}%` }}
        />
      )}
    </span>
  )
}
