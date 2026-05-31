"use client"

import { memo, useMemo } from "react"
import {
  ReactFlow,
  Background,
  type Node,
  type Edge,
  type NodeTypes,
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
      className={`rounded-xl border-2 px-4 py-3 min-w-[200px] ${data.color}`}
    >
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
    </div>
  )
}

const nodeTypes: NodeTypes = { layer: memo(LayerNode) as any }

/* ── 架构数据 ────────────────────────────────────────────── */

function buildGraph() {
  const nodes: Node[] = [
    {
      id: "client",
      type: "layer",
      position: { x: 0, y: 0 },
      data: {
        label: "Client Layer",
        color: "bg-sky-50 border-sky-300 text-sky-800",
        items: [
          { name: "Next.js 16", badge: "SSR/SSG" },
          { name: "React 19" },
          { name: "Tailwind v4" },
          { name: "shadcn/ui" },
          { name: "React Query" },
          { name: "Zustand" },
        ],
      },
    },
    {
      id: "gateway",
      type: "layer",
      position: { x: 0, y: 130 },
      data: {
        label: "API Gateway",
        color: "bg-violet-50 border-violet-300 text-violet-800",
        items: [
          { name: "JWT Auth" },
          { name: "RSA 2048" },
          { name: "Tenant Filter" },
          { name: "Permission Guard" },
          { name: "WebSocket" },
        ],
      },
    },
    {
      id: "service",
      type: "layer",
      position: { x: 0, y: 260 },
      data: {
        label: "Service Layer",
        color: "bg-emerald-50 border-emerald-300 text-emerald-800",
        items: [
          { name: "NestJS 11", badge: "TS 5" },
          { name: "BullMQ" },
          { name: "Prisma 7" },
          { name: "Nodemailer" },
          { name: "ssh2" },
          { name: "ioredis" },
        ],
      },
    },
    {
      id: "data",
      type: "layer",
      position: { x: 0, y: 390 },
      data: {
        label: "Data & Storage",
        color: "bg-amber-50 border-amber-300 text-amber-800",
        items: [
          { name: "PostgreSQL" },
          { name: "Redis 7" },
          { name: "S3 / OSS / MinIO" },
          { name: "Local FS" },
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
 * 层级：Client → API Gateway → Service → Data & Storage
 */
export function ArchitectureDiagram() {
  const { nodes, edges } = useMemo(() => buildGraph(), [])

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Layers className="h-4 w-4" />
          系统架构
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-[440px] rounded-lg border bg-muted/20">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            fitView
            fitViewOptions={{ padding: 0.15 }}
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
