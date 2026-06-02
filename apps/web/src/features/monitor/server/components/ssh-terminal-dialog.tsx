"use client"

import { useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Terminal as TerminalIcon, Loader2 } from "lucide-react"

interface SshTerminalDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  serverId: number | null
  serverName: string
}

export function SshTerminalDialog({
  open,
  onOpenChange,
  serverId,
  serverName,
}: SshTerminalDialogProps) {
  const { t } = useTranslation()
  const terminalRef = useRef<HTMLDivElement>(null)
  const wsRef = useRef<WebSocket | null>(null)
  const [connecting, setConnecting] = useState(true)

  useEffect(() => {
    if (!open || !serverId || !terminalRef.current) return

    let terminal: any
    let fitAddon: any
    let resizeObserver: ResizeObserver | null = null

    setConnecting(true)

    const initTerminal = async () => {
      try {
        // 动态加载 xterm，避免 SSR 报错
        const { Terminal } = await import("xterm")
        const { FitAddon } = await import("xterm-addon-fit")
        await import("xterm/css/xterm.css")

        terminal = new Terminal({
          cursorBlink: true,
          fontFamily: 'Consolas, Menlo, Monaco, "Courier New", monospace',
          fontSize: 13,
          theme: {
            background: "#1e1e1e",
            foreground: "#d4d4d4",
            cursor: "#c7c7c7",
            selectionBackground: "#3a3d41",
            black: "#000000",
            red: "#cd3131",
            green: "#0dbc79",
            yellow: "#e5e510",
            blue: "#2472c8",
            magenta: "#bc3fbc",
            cyan: "#11a8cd",
            white: "#e5e5e5",
          },
        })

        fitAddon = new FitAddon()
        terminal.loadAddon(fitAddon)
        
        if (terminalRef.current) {
          terminal.open(terminalRef.current)
          fitAddon.fit()
        }

        // 建立 WebSocket 连接
        const token = localStorage.getItem("token")
        const isLocalDev = process.env.NODE_ENV === 'development'
        const protocol = isLocalDev
          ? "ws:"
          : (window.location.protocol === "https:" ? "wss:" : "ws:")
        const wsHost = isLocalDev
          ? (process.env.NEXT_PUBLIC_WS_HOST || "localhost:4000")
          : window.location.host
        const wsUrl = `${protocol}//${wsHost}/ssh?token=${token}&serverId=${serverId}`

        const ws = new WebSocket(wsUrl)
        wsRef.current = ws

        ws.onopen = () => {
          setConnecting(false)
          terminal.focus()
          // 初始调整窗口行列大小
          const dims = fitAddon.proposeDimensions()
          if (dims) {
            ws.send(JSON.stringify({ type: "resize", cols: dims.cols, rows: dims.rows }))
          }
        }

        ws.onmessage = (event) => {
          if (typeof event.data === "string" || event.data instanceof Buffer) {
            terminal.write(event.data)
          } else {
            // 处理二进制流或是 Reader
            const reader = new FileReader()
            reader.onload = () => {
              terminal.write(new Uint8Array(reader.result as ArrayBuffer))
            }
            reader.readAsArrayBuffer(event.data)
          }
        }

        ws.onclose = (event) => {
          terminal.write(`\r\n[${t("monitor.server.terminal.wsClosed")}: ${event.reason || t("monitor.server.terminal.unknownReason")}]\r\n`)
          setConnecting(false)
        }

        ws.onerror = () => {
          terminal.write(`\r\n[${t("monitor.server.terminal.wsError")}]\r\n`)
          setConnecting(false)
        }

        // 监听终端按键输入并转发至 SSH
        terminal.onData((data: string) => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(data)
          }
        })

        // 窗口及容器自适应大小监听
        const handleResize = () => {
          try {
            fitAddon.fit()
            const dims = fitAddon.proposeDimensions()
            if (dims && ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: "resize", cols: dims.cols, rows: dims.rows }))
            }
          } catch {
            // ignore
          }
        }

        resizeObserver = new ResizeObserver(() => {
          handleResize()
        })
        if (terminalRef.current) {
          resizeObserver.observe(terminalRef.current)
        }

      } catch (err: any) {
        console.error("Xterm load error: ", err)
      }
    }

    initTerminal()

    return () => {
      if (wsRef.current) {
        wsRef.current.close()
        wsRef.current = null
      }
      if (terminal) {
        terminal.dispose()
      }
      if (resizeObserver) {
        resizeObserver.disconnect()
      }
    }
  }, [open, serverId, t])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[850px] max-h-[85vh] h-[550px] flex flex-col p-4 bg-[#1e1e1e] border-zinc-800 text-zinc-100">
        <DialogHeader className="border-b border-zinc-800 pb-3 flex flex-row items-center gap-2 space-y-0 text-zinc-100 shrink-0">
          <TerminalIcon className="h-5 w-5 text-emerald-500" />
          <DialogTitle className="text-sm font-semibold truncate">
            {t("system.monitor.server.sshTerminal")} - {serverName}
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 relative bg-[#1e1e1e] overflow-hidden rounded-md min-h-0 mt-2">
          {connecting && (
            <div className="absolute inset-0 flex items-center justify-center bg-[#1e1e1e]/90 z-10 text-zinc-400 text-sm gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-emerald-500" />
              {t("system.monitor.server.connectingHost")}
            </div>
          )}
          <div
            ref={terminalRef}
            className="w-full h-full text-zinc-100 [&_.xterm-viewport]:bg-[#1e1e1e]"
            style={{ minHeight: "100%" }}
          />
        </div>
      </DialogContent>
    </Dialog>
  )
}
