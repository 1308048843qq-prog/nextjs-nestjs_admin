"use client"

import { memo, useMemo } from "react"
import { useTranslation } from "react-i18next"
import {
  ReactFlow,
  Background,
  type Node,
  type Edge,
  type NodeTypes,
  Handle,
  Position,
} from "@xyflow/react"
import "@xyflow/react/dist/style.css"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Layers } from "lucide-react"

/* ── 自定义节点 ────────────────────────────────────────────── */

interface LayerNodeProps {
  data: {
    label: string
    color: string
    items: { name: string; badge?: string }[]
  }
}

function LayerNode({ data }: LayerNodeProps) {
  return (
    <div
      className={`rounded-xl border-2 px-4 py-3 min-w-[200px] relative ${data.color}`}
    >
      <Handle
        type="target"
        position={Position.Top}
        className="!w-0 !h-0 opacity-0 pointer-events-none"
      />
      <div className="text-[11px] font-semibold uppercase tracking-wider mb-1.5 opacity-60">
        {data.label}
      </div>
      <div className="flex flex-wrap gap-1">
        {data.items.map((item) => (
          <span
            key={item.name}
            className="inline-flex items-center gap-1 rounded-md bg-white/70 dark:bg-black/30 px-2 py-0.5 text-[11px] font-medium border border-black/5"
          >
            {item.name}
            {item.badge && (
              <span className="text-[9px] opacity-50">{item.badge}</span>
            )}
          </span>
        ))}
      </div>
      <Handle
        type="source"
        position={Position.Bottom}
        className="!w-0 !h-0 opacity-0 pointer-events-none"
      />
    </div>
  )
}

const nodeTypes: NodeTypes = { layer: memo(LayerNode) as any }

/* ── 架构数据（层名保持英文技术术语） ────────────────────── */

function buildGraph() {
  const nodes: Node[] = [
    {
      id: "client",
      type: "layer",
      position: { x: 0, y: 0 },
      data: {
        label: "Client",
        color: "bg-sky-50 border-sky-300 text-sky-800",
        items: [
          { name: "Next.js 16" },
          { name: "React 19" },
          { name: "shadcn/ui" },
        ],
      },
    },
    {
      id: "gateway",
      type: "layer",
      position: { x: 0, y: 80 },
      data: {
        label: "API Gateway",
        color: "bg-violet-50 border-violet-300 text-violet-800",
        items: [
          { name: "JWT Auth" },
          { name: "RSA 2048" },
          { name: "Tenant" },
        ],
      },
    },
    {
      id: "service",
      type: "layer",
      position: { x: 0, y: 160 },
      data: {
        label: "Service",
        color: "bg-emerald-50 border-emerald-300 text-emerald-800",
        items: [
          { name: "NestJS 11" },
          { name: "Prisma 7" },
          { name: "BullMQ" },
        ],
      },
    },
    {
      id: "data",
      type: "layer",
      position: { x: 0, y: 240 },
      data: {
        label: "Data & Storage",
        color: "bg-amber-50 border-amber-300 text-amber-800",
        items: [
          { name: "PostgreSQL" },
          { name: "Redis 7" },
          { name: "S3/OSS" },
        ],
      },
    },
  ]

  const edges: Edge[] = [
    { id: "e1", source: "client", target: "gateway", animated: true, style: { stroke: "#94a3b8" } },
    { id: "e2", source: "gateway", target: "service", animated: true, style: { stroke: "#94a3b8" } },
    { id: "e3", source: "service", target: "data", animated: true, style: { stroke: "#94a3b8" } },
  ]

  return { nodes, edges }
}

/* ── 主组件 ────────────────────────────────────────────── */

/**
 * 系统架构图 — ReactFlow 分层可视化。
 */
export function ArchitectureDiagram() {
  const { t } = useTranslation()
  const { nodes, edges } = useMemo(() => buildGraph(), [])

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Layers className="h-4 w-4" />
          {t("dashboard.architecture")}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[240px] rounded-lg border bg-muted/20">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            fitView
            fitViewOptions={{ padding: 0.1 }}
            proOptions={{ hideAttribution: true }}
            nodesDraggable={false}
            nodesConnectable={false}
          >
            <Background gap={20} size={1} />
          </ReactFlow>
        </div>
      </CardContent>
    </Card>
  )
}
