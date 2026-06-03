"use client"

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { projectApi, projectTaskApi } from "@/lib/api"
import { useCurrentPageMeta } from "@/hooks/use-current-page-meta"
import { SectionPageLayout } from "@/components/layout/components/section-page-layout"
import { Layers, Minus, Diamond, Spline } from "lucide-react"
import type {
  Project,
  ProjectTask,
  ProjectTaskDependency,
  ProjectGanttData,
  PageResult,
} from "@/types/project"
import { ProjectPicker } from "../components/project-picker"

interface GanttRow {
  task: ProjectTask
  depth: number
  start: number | null
  end: number | null
}

const DAY = 86400000
const ROW_H = 40 // 单行像素高度，左树与右时间轴共用以保持对齐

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
  const queryClient = useQueryClient()
  const { icon: PageIcon, title: pageTitle } = useCurrentPageMeta()
  const [projectId, setProjectId] = useState<number | null>(null)
  const [projectName, setProjectName] = useState<string | null>(null)

  const { data: projectResult } = useQuery<PageResult<Project>>({
    queryKey: ["gantt-projects"],
    queryFn: () => projectApi.list({ page: 1, pageSize: 200 }),
  })
  const projects: Project[] = useMemo(() => projectResult?.items || [], [projectResult])

  // 默认选中第一个项目
  useEffect(() => {
    if (projectId == null && projects.length) {
      setProjectId(projects[0].id)
      setProjectName(projects[0].name)
    }
  }, [projects, projectId])

  const { data: gantt } = useQuery<ProjectGanttData>({
    queryKey: ["gantt-tree", projectId],
    queryFn: () => projectTaskApi.gantt(projectId as number),
    enabled: projectId != null,
  })
  const tree = useMemo(() => gantt?.tasks ?? [], [gantt])
  const deps = useMemo(() => gantt?.deps ?? [], [gantt])

  const rows = useMemo(() => flatten(tree, 0, []), [tree])
  const rowIndexById = useMemo(() => {
    const m = new Map<number, number>()
    rows.forEach((r, i) => m.set(r.task.id, i))
    return m
  }, [rows])

  const addDep = useMutation({
    mutationFn: (v: { fromTaskId: number; toTaskId: number }) =>
      projectTaskApi.addDep({ projectId: projectId as number, ...v }),
    onSuccess: () => {
      toast.success(t("project.gantt.depAdded"))
      queryClient.invalidateQueries({ queryKey: ["gantt-tree", projectId] })
    },
    onError: (err: unknown) => {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message
      toast.error(msg || t("project.gantt.depAddFail"))
    },
  })

  const removeDep = useMutation({
    mutationFn: (id: number) => projectTaskApi.removeDep(id),
    onSuccess: () => {
      toast.success(t("project.gantt.depRemoved"))
      queryClient.invalidateQueries({ queryKey: ["gantt-tree", projectId] })
    },
    onError: () => toast.error(t("common.deleteFail")),
  })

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
    const tickCount = 6
    const step = Math.max(Math.ceil(total / tickCount / DAY) * DAY, DAY)
    const arr: number[] = []
    for (let tms = minDay; tms <= maxDay; tms += step) arr.push(tms)
    return { min: minDay, span: total, ticks: arr }
  }, [rows])

  // 右侧时间轴像素宽度（用于把百分比换算成 SVG 坐标）
  const timelineRef = useRef<HTMLDivElement>(null)
  const [tlWidth, setTlWidth] = useState(0)
  useLayoutEffect(() => {
    const el = timelineRef.current
    if (!el) return
    const update = () => setTlWidth(el.clientWidth)
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [rows.length])

  const pctMs = useCallback((ms: number) => (span ? ((ms - min) / span) : 0), [span, min])
  const xOf = useCallback((ms: number) => pctMs(ms) * tlWidth, [pctMs, tlWidth])
  const fmt = (ms: number) =>
    new Date(ms).toLocaleDateString("zh-CN", { month: "2-digit", day: "2-digit" })

  // 单个任务在时间轴上的左右锚点像素坐标（无日期返回 null）
  const anchors = useCallback(
    (row: GanttRow): { left: number; right: number } | null => {
      const { task, start, end } = row
      if (task.taskType === 3) {
        const at = end ?? start
        if (at == null) return null
        const x = xOf(at)
        return { left: x, right: x }
      }
      if (start == null && end == null) return null
      const s = start ?? end!
      const e = end ?? start!
      return { left: xOf(Math.min(s, e)), right: xOf(Math.max(s, e)) }
    },
    [xOf],
  )

  // 依赖拖拽状态
  const [drag, setDrag] = useState<{ fromId: number; x: number; y: number } | null>(null)
  const dragFromRef = useRef<number | null>(null)

  const pointFromEvent = (e: PointerEvent | React.PointerEvent) => {
    const el = timelineRef.current
    if (!el) return { x: 0, y: 0, rowIndex: -1 }
    const rect = el.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    return { x, y, rowIndex: Math.floor(y / ROW_H) }
  }

  const startDrag = (fromId: number, e: React.PointerEvent) => {
    e.preventDefault()
    e.stopPropagation()
    dragFromRef.current = fromId
    const { x, y } = pointFromEvent(e)
    setDrag({ fromId, x, y })
  }

  useEffect(() => {
    if (!drag) return
    const onMove = (e: PointerEvent) => {
      const { x, y } = pointFromEvent(e)
      setDrag((d) => (d ? { ...d, x, y } : d))
    }
    const onUp = (e: PointerEvent) => {
      const fromId = dragFromRef.current
      const { rowIndex } = pointFromEvent(e)
      dragFromRef.current = null
      setDrag(null)
      if (fromId == null || rowIndex < 0 || rowIndex >= rows.length) return
      const toId = rows[rowIndex].task.id
      if (toId === fromId) return
      addDep.mutate({ fromTaskId: fromId, toTaskId: toId })
    }
    window.addEventListener("pointermove", onMove)
    window.addEventListener("pointerup", onUp)
    return () => {
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerup", onUp)
    }
  }, [drag, rows, addDep])

  // 依赖连线几何（前置右锚 -> 后置左锚，正交折线 + 箭头）
  const depPaths = useMemo(() => {
    if (!tlWidth) return [] as Array<{ dep: ProjectTaskDependency; d: string; mid: { x: number; y: number } }>
    const out: Array<{ dep: ProjectTaskDependency; d: string; mid: { x: number; y: number } }> = []
    for (const dep of deps) {
      const fi = rowIndexById.get(dep.fromTaskId)
      const ti = rowIndexById.get(dep.toTaskId)
      if (fi == null || ti == null) continue
      const fa = anchors(rows[fi])
      const ta = anchors(rows[ti])
      if (!fa || !ta) continue
      const fy = fi * ROW_H + ROW_H / 2
      const ty = ti * ROW_H + ROW_H / 2
      const fx = fa.right
      const tx = ta.left
      const gap = 12
      const elbow = Math.max(fx + gap, tx - gap)
      const d = `M ${fx} ${fy} H ${elbow} V ${ty} H ${tx}`
      out.push({ dep, d, mid: { x: elbow, y: (fy + ty) / 2 } })
    }
    return out
  }, [deps, rows, rowIndexById, anchors, tlWidth])

  const svgHeight = rows.length * ROW_H

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title icon={PageIcon}>{pageTitle}</SectionPageLayout.Title>
      <SectionPageLayout.Content>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">{t("project.fields.projectName")}:</span>
            <ProjectPicker
              value={projectId}
              projectName={projectName}
              onChange={(p) => {
                setProjectId(p.id)
                setProjectName(p.name)
              }}
              className="w-64"
            />
          </div>
          <div className="text-muted-foreground flex flex-wrap items-center gap-4 text-xs">
            <span className="flex items-center gap-1.5">
              <Layers className="size-3.5 text-violet-600" /> {t("project.gantt.taskGroup")}
            </span>
            <span className="flex items-center gap-1.5">
              <Minus className="size-3.5 text-blue-600" /> {t("project.gantt.task")}
            </span>
            <span className="flex items-center gap-1.5">
              <Diamond className="size-3.5 text-amber-600" /> {t("project.gantt.milestone")}
            </span>
            <span className="flex items-center gap-1.5">
              <Spline className="size-3.5 text-rose-500" /> {t("project.gantt.dependency")}
            </span>
          </div>
        </div>

        <p className="text-muted-foreground mb-2 text-xs">{t("project.gantt.depHint")}</p>

        <div className="bg-card overflow-x-auto rounded-lg border">
          <div className="min-w-[760px]">
            {/* 表头：左侧任务列 + 右侧时间刻度 */}
            <div className="bg-muted/40 flex border-b text-xs font-medium">
              <div className="w-72 shrink-0 px-3 py-2">{t("project.fields.taskTitle")}</div>
              <div className="relative flex-1 py-2">
                {span ? (
                  ticks.map((tms) => (
                    <span
                      key={tms}
                      className="text-muted-foreground absolute -translate-x-1/2"
                      style={{ left: `${pctMs(tms) * 100}%` }}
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
              <div className="flex">
                {/* 左侧：任务树节点结构 */}
                <div className="w-72 shrink-0 border-r">
                  {rows.map(({ task, depth }) => (
                    <div
                      key={task.id}
                      className="hover:bg-muted/30 flex items-center gap-2 border-b text-sm last:border-b-0"
                      style={{ height: ROW_H, paddingLeft: `${depth * 16 + 12}px`, paddingRight: 8 }}
                    >
                      {task.taskType === 1 ? (
                        <Layers className="size-3.5 shrink-0 text-violet-600" />
                      ) : task.taskType === 3 ? (
                        <Diamond className="size-3.5 shrink-0 text-amber-600" />
                      ) : (
                        <Minus className="size-3.5 shrink-0 text-blue-600" />
                      )}
                      <span className={`truncate ${task.taskType === 1 ? "font-semibold" : ""}`}>
                        {task.title}
                      </span>
                    </div>
                  ))}
                </div>

                {/* 右侧：时间轴 + 依赖连线 */}
                <div
                  ref={timelineRef}
                  className="relative flex-1"
                  style={{ height: svgHeight }}
                >
                  {/* 行背景 */}
                  {rows.map(({ task }, i) => (
                    <div
                      key={task.id}
                      className="hover:bg-muted/20 absolute inset-x-0 border-b last:border-b-0"
                      style={{ top: i * ROW_H, height: ROW_H }}
                    />
                  ))}

                  {/* 任务条 / 里程碑点 + 拖拽手柄 */}
                  {rows.map((row, i) =>
                    tlWidth > 0 ? (
                      <GanttBar
                        key={row.task.id}
                        row={row}
                        rowTop={i * ROW_H}
                        anchors={anchors(row)}
                        onStartDrag={startDrag}
                        t={t}
                      />
                    ) : null,
                  )}

                  {/* 依赖连线 SVG 覆盖层 */}
                  <svg
                    className="pointer-events-none absolute inset-0 overflow-visible"
                    width={tlWidth}
                    height={svgHeight}
                  >
                    <defs>
                      <marker
                        id="gantt-arrow"
                        markerWidth="8"
                        markerHeight="8"
                        refX="6"
                        refY="3"
                        orient="auto"
                      >
                        <path d="M0,0 L6,3 L0,6 Z" className="fill-rose-500" />
                      </marker>
                    </defs>
                    {depPaths.map(({ dep, d }) => (
                      <path
                        key={dep.id}
                        d={d}
                        fill="none"
                        className="pointer-events-auto cursor-pointer stroke-rose-400 hover:stroke-rose-600"
                        strokeWidth={1.5}
                        markerEnd="url(#gantt-arrow)"
                        onClick={() => removeDep.mutate(dep.id)}
                      >
                        <title>{t("project.gantt.depRemoveHint")}</title>
                      </path>
                    ))}
                    {/* 拖拽中的临时连线 */}
                    {drag &&
                      (() => {
                        const fi = rowIndexById.get(drag.fromId)
                        if (fi == null) return null
                        const fa = anchors(rows[fi])
                        if (!fa) return null
                        const fy = fi * ROW_H + ROW_H / 2
                        return (
                          <line
                            x1={fa.right}
                            y1={fy}
                            x2={drag.x}
                            y2={drag.y}
                            className="stroke-rose-500"
                            strokeWidth={1.5}
                            strokeDasharray="4 3"
                          />
                        )
                      })()}
                  </svg>
                </div>
              </div>
            ) : (
              <div className="text-muted-foreground flex h-24 items-center justify-center text-sm">
                {projectId == null ? t("project.gantt.selectProject") : t("project.gantt.noTasks")}
              </div>
            )}
          </div>
        </div>
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}

function GanttBar({
  row,
  rowTop,
  anchors,
  onStartDrag,
  t,
}: {
  row: GanttRow
  rowTop: number
  anchors: { left: number; right: number } | null
  onStartDrag: (fromId: number, e: React.PointerEvent) => void
  t: (k: string) => string
}) {
  const { task, start, end } = row
  const centerY = rowTop + ROW_H / 2

  if (!anchors) {
    return (
      <span
        className="text-muted-foreground absolute left-3 text-xs"
        style={{ top: centerY, transform: "translateY(-50%)" }}
      >
        {t("project.gantt.noPlan")}
      </span>
    )
  }

  // 拖拽手柄：从该任务右锚点拉出依赖
  const handle = (
    <span
      role="button"
      tabIndex={-1}
      title={t("project.gantt.depDragHandle")}
      onPointerDown={(e) => onStartDrag(task.id, e)}
      className="absolute z-10 size-3 -translate-y-1/2 cursor-crosshair rounded-full border-2 border-white bg-rose-500 opacity-70 hover:opacity-100"
      style={{ left: anchors.right, top: centerY, marginLeft: -6 }}
    />
  )

  // 里程碑：菱形点
  if (task.taskType === 3) {
    return (
      <>
        <span
          className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-[2px] bg-amber-500 ring-2 ring-amber-200"
          style={{ left: anchors.left, top: centerY }}
          title={end ? new Date(end).toLocaleDateString("zh-CN") : undefined}
        />
        {handle}
      </>
    )
  }

  const left = anchors.left
  const width = Math.max(anchors.right - anchors.left, 2)
  const isGroup = task.taskType === 1
  const s = start ?? end!
  const e = end ?? start!

  return (
    <>
      <span
        className={`absolute -translate-y-1/2 rounded ${
          isGroup ? "h-2.5 bg-violet-500/80" : "h-4 bg-blue-500/80"
        }`}
        style={{ left, width, top: centerY }}
        title={`${new Date(s).toLocaleDateString("zh-CN")} ~ ${new Date(e).toLocaleDateString("zh-CN")}`}
      >
        {!isGroup && task.progress > 0 && (
          <span
            className="block h-full rounded bg-blue-600"
            style={{ width: `${Math.min(task.progress, 100)}%` }}
          />
        )}
      </span>
      {handle}
    </>
  )
}
