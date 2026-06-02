"use client"

import { useState, useCallback, useMemo } from "react"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { sysServerManagerApi } from "@/lib/api"
import { Button } from "@/components/ui/button"
import { SshTerminalDialog } from "./ssh-terminal-dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { toast } from "sonner"
import {
  Server,
  Plus,
  Search,
  RotateCcw,
  Trash2,
  Edit2,
  Terminal,
  Activity,
  CheckCircle2,
} from "lucide-react"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from "@/components/ui/tooltip"
import { TablePagination } from "@/components/table-pagination"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

interface ActionTooltipButtonProps extends React.ComponentPropsWithoutRef<typeof Button> {
  tooltip: string;
  children: React.ReactNode;
}

function ActionTooltipButton({ tooltip, children, ...props }: ActionTooltipButtonProps) {
  return (
    <Tooltip>
      <TooltipTrigger render={<span />}>
        <Button {...props}>
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>
        {tooltip}
      </TooltipContent>
    </Tooltip>
  );
}

interface ServerFormData {
  name: string
  host: string
  port: number
  username: string
  authType: number
  password?: string
  privateKey?: string
  passphrase?: string
  description?: string
  status: number
  sort: number
}

const defaultFormData: ServerFormData = {
  name: "",
  host: "",
  port: 22,
  username: "root",
  authType: 1,
  password: "",
  privateKey: "",
  passphrase: "",
  description: "",
  status: 1,
  sort: 1,
}

export function SshServerManager() {
  const { t, i18n } = useTranslation()
  const queryClient = useQueryClient()

  // 根据当前语言动态选择时间本地化区域
  const dateLocale = useMemo(() => {
    const lang = i18n.language || "en"
    if (lang.toLowerCase().startsWith("zh")) return "zh-CN"
    if (lang.toLowerCase().startsWith("en")) return "en-US"
    return lang
  }, [i18n.language])

  // 状态
  const [queryParams, setQueryParams] = useState({
    page: 1,
    pageSize: 10,
  })
  const [searchForm, setSearchForm] = useState({
    name: "",
    host: "",
  })

  const [formOpen, setFormOpen] = useState(false)
  const [editingServer, setEditingServer] = useState<any | null>(null)
  const [formData, setFormData] = useState<ServerFormData>(defaultFormData)

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deletingServer, setDeletingServer] = useState<any | null>(null)

  // 正在测试连接的服务器 ID 映射
  const [testingIds, setTestingIds] = useState<Record<number, boolean>>({})
  // 临时连接测试加载状态
  const [isTestingTemp, setIsTestingTemp] = useState(false)

  // 终端弹窗状态
  const [terminalOpen, setTerminalOpen] = useState(false)
  const [terminalServer, setTerminalServer] = useState<any | null>(null)

  const handleOpenTerminal = (server: any) => {
    setTerminalServer(server)
    setTerminalOpen(true)
  }

  // 1. 获取服务器列表
  const { data: result, isLoading, refetch } = useQuery({
    queryKey: ["sys-servers", queryParams],
    queryFn: () => {
      const params: Record<string, unknown> = { ...queryParams }
      if (searchForm.name) params.name = searchForm.name
      if (searchForm.host) params.host = searchForm.host
      return sysServerManagerApi.list(params)
    },
  })

  const items = result?.items || result?.data?.items || []
  const total = result?.total || result?.data?.total || 0

  // 2. Mutations
  const createMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => sysServerManagerApi.create(data),
    onSuccess: () => {
      toast.success(t("monitor.server.msg.createSuccess"))
      setFormOpen(false)
      queryClient.invalidateQueries({ queryKey: ["sys-servers"] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("monitor.server.msg.createFail")),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Record<string, unknown> }) =>
      sysServerManagerApi.update({ id, ...data }),
    onSuccess: () => {
      toast.success(t("monitor.server.msg.updateSuccess"))
      setFormOpen(false)
      setEditingServer(null)
      queryClient.invalidateQueries({ queryKey: ["sys-servers"] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("monitor.server.msg.updateFail")),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => sysServerManagerApi.remove(id),
    onSuccess: () => {
      toast.success(t("monitor.server.msg.deleteSuccess"))
      setDeleteDialogOpen(false)
      queryClient.invalidateQueries({ queryKey: ["sys-servers"] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("monitor.server.msg.deleteFail")),
  })

  // 3. 测试服务器 SSH 端口连通性
  const handleTestConnection = async (id: number) => {
    setTestingIds((prev) => ({ ...prev, [id]: true }))
    try {
      const res = await sysServerManagerApi.test(id)
      if (res.success) {
        toast.success(t("monitor.server.msg.connectSuccess", { id }))
      } else {
        toast.error(t("monitor.server.msg.connectFail", { id, message: res.message }))
      }
      refetch() // 自动刷新列表获取最新的最后连接时间
    } catch (e: any) {
      toast.error(e?.response?.data?.message || t("monitor.server.msg.testException"))
    } finally {
      setTestingIds((prev) => ({ ...prev, [id]: false }))
    }
  }

  // 4. 临时参数连通性测试
  const handleTestTemp = async () => {
    if (!formData.host || !formData.port) {
      toast.error(t("monitor.server.msg.needHostAndPort"))
      return
    }
    setIsTestingTemp(true)
    try {
      const res = await sysServerManagerApi.testTemp({
        host: formData.host,
        port: Number(formData.port),
      })
      if (res.success) {
        toast.success(t("monitor.server.msg.tempTestSuccess"))
      } else {
        toast.error(t("monitor.server.msg.tempTestFail", { message: res.message || t("monitor.server.msg.portNotOpen") }))
      }
    } catch (e: any) {
      toast.error(e?.response?.data?.message || t("monitor.server.msg.tempTestException"))
    } finally {
      setIsTestingTemp(false)
    }
  }

  // 按钮行动处理器
  const handleSearch = useCallback(() => {
    setQueryParams((p) => ({ ...p, page: 1 }))
  }, [])

  const handleReset = useCallback(() => {
    setSearchForm({ name: "", host: "" })
    setQueryParams({ page: 1, pageSize: 10 })
  }, [])

  const handleAdd = useCallback(() => {
    setEditingServer(null)
    setFormData(defaultFormData)
    setFormOpen(true)
  }, [])

  const handleEdit = useCallback((server: any) => {
    setEditingServer(server)
    setFormData({
      name: server.name,
      host: server.host,
      port: server.port,
      username: server.username,
      authType: server.authType ?? 1,
      password: server.password || "",
      privateKey: server.privateKey || "",
      passphrase: server.passphrase || "",
      description: server.description || "",
      status: server.status ?? 1,
      sort: server.sort ?? 1,
    })
    setFormOpen(true)
  }, [])

  const handleSubmit = useCallback(async () => {
    if (!formData.name || !formData.host || !formData.port || !formData.username) {
      toast.error(t("monitor.server.msg.fillRequired"))
      return
    }

    const { encryptPassword } = await import("@/lib/crypto")
    const encryptedPassword = formData.password ? await encryptPassword(formData.password) : null
    const encryptedPassphrase = formData.passphrase ? await encryptPassword(formData.passphrase) : null

    const data: Record<string, unknown> = {
      name: formData.name,
      host: formData.host,
      port: Number(formData.port),
      username: formData.username,
      authType: formData.authType,
      password: encryptedPassword,
      privateKey: formData.privateKey || null,
      passphrase: encryptedPassphrase,
      description: formData.description || "",
      status: formData.status,
      sort: Number(formData.sort),
    }

    if (editingServer) {
      updateMutation.mutate({ id: editingServer.id, data })
    } else {
      createMutation.mutate(data)
    }
  }, [formData, editingServer, createMutation, updateMutation, t])

  return (
    <TooltipProvider>
    <div className="space-y-4">
      {/* 搜索与动作栏 */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-card border rounded-xl p-4">
        <div className="flex flex-wrap items-center gap-3">
          <Input
            placeholder={t("monitor.server.placeholder.searchByName")}
            value={searchForm.name}
            onChange={(e) => setSearchForm((p) => ({ ...p, name: e.target.value }))}
            className="h-9 w-44"
          />
          <Input
            placeholder={t("monitor.server.placeholder.searchByHost")}
            value={searchForm.host}
            onChange={(e) => setSearchForm((p) => ({ ...p, host: e.target.value }))}
            className="h-9 w-44"
          />
          <Button size="sm" onClick={handleSearch} className="h-9">
            <Search className="mr-1.5 h-3.5 w-3.5" />
            {t("common.actions.search")}
          </Button>
          <Button size="sm" variant="outline" onClick={handleReset} className="h-9">
            <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
            {t("common.actions.reset")}
          </Button>
        </div>

        <Button onClick={handleAdd} size="sm" className="h-9">
          <Plus className="mr-1.5 h-4 w-4" />
          {t("monitor.server.actions.addServer")}
        </Button>
      </div>

      {/* 服务器列表 Table */}
      <div className="rounded-xl border bg-card overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12 text-center">ID</TableHead>
              <TableHead>{t("monitor.server.fields.name")}</TableHead>
              <TableHead>{t("monitor.server.fields.host")}</TableHead>
              <TableHead className="text-center">{t("monitor.server.fields.port")}</TableHead>
              <TableHead>{t("monitor.server.fields.username")}</TableHead>
              <TableHead className="text-center">{t("monitor.server.fields.status")}</TableHead>
              <TableHead className="text-center">{t("monitor.server.fields.lastConnect")}</TableHead>
              <TableHead className="text-center">{t("common.operation")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-10 text-muted-foreground">
                  {t("common.loading")}
                </TableCell>
              </TableRow>
            ) : items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-10 text-muted-foreground">
                  {t("monitor.server.empty")}
                </TableCell>
              </TableRow>
            ) : (
              items.map((server: any) => (
                <TableRow key={server.id} className="hover:bg-muted/40 transition-colors">
                  <TableCell className="text-center text-xs text-muted-foreground font-mono">
                    {server.id}
                  </TableCell>
                  <TableCell className="font-semibold flex items-center gap-2">
                    <Server className="h-4 w-4 text-primary shrink-0" />
                    <span>{server.name}</span>
                  </TableCell>
                  <TableCell className="font-mono text-sm">{server.host}</TableCell>
                  <TableCell className="text-center font-mono text-xs">{server.port}</TableCell>
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {server.username}
                  </TableCell>
                  <TableCell className="text-center">
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium border ${
                        server.status === 1
                          ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
                          : "bg-slate-500/10 text-slate-600 border-slate-500/20"
                      }`}
                    >
                      {server.status === 1 ? t("monitor.server.status.monitoring") : t("monitor.server.status.disabled")}
                    </span>
                  </TableCell>
                  <TableCell className="text-center text-xs font-mono text-muted-foreground">
                    {server.lastConnectTime ? (
                      <span className="flex items-center justify-center gap-1 text-emerald-600">
                        <CheckCircle2 className="h-3 w-3" />
                        {new Date(server.lastConnectTime).toLocaleString(dateLocale)}
                      </span>
                    ) : (
                      <span className="text-muted-foreground/60">-</span>
                    )}
                  </TableCell>
                  <TableCell className="text-center">
                    <div className="flex items-center justify-center gap-1">
                      <ActionTooltipButton
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-zinc-600 hover:text-zinc-700 hover:bg-zinc-500/10"
                        onClick={() => handleOpenTerminal(server)}
                        tooltip={t("system.monitor.server.connectTerminal")}
                      >
                        <Terminal className="h-3.5 w-3.5" />
                      </ActionTooltipButton>
                      <ActionTooltipButton
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-500/10"
                        onClick={() => handleTestConnection(server.id)}
                        disabled={testingIds[server.id]}
                        tooltip={t("monitor.server.actions.test")}
                      >
                        <Activity className={`h-3.5 w-3.5 ${testingIds[server.id] ? "animate-pulse" : ""}`} />
                      </ActionTooltipButton>
                      <ActionTooltipButton
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-blue-600 hover:text-blue-700 hover:bg-blue-500/10"
                        onClick={() => handleEdit(server)}
                        tooltip={t("common.actions.edit")}
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </ActionTooltipButton>
                      <ActionTooltipButton
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={() => {
                          setDeletingServer(server)
                          setDeleteDialogOpen(true)
                        }}
                        tooltip={t("common.actions.delete")}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </ActionTooltipButton>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
        {total > 0 && (
          <TablePagination
            page={queryParams.page}
            pageSize={queryParams.pageSize}
            total={total}
            onPageChange={(page) => setQueryParams((p) => ({ ...p, page }))}
            onPageSizeChange={(pageSize) => setQueryParams((p) => ({ ...p, pageSize, page: 1 }))}
          />
        )}
      </div>

      {/* CRUD Form Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-[550px]">
          <DialogHeader>
            <DialogTitle>
              {editingServer ? t("monitor.server.dialog.editTitle") : t("monitor.server.dialog.addTitle")}
            </DialogTitle>
            <DialogDescription>{t("monitor.server.dialog.description")}</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4 max-h-[480px] overflow-y-auto px-1">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>{t("monitor.server.fields.name")} <span className="text-destructive">*</span></Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
                  placeholder={t("monitor.server.placeholder.name")}
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("monitor.server.fields.host")} <span className="text-destructive">*</span></Label>
                <Input
                  value={formData.host}
                  onChange={(e) => setFormData((p) => ({ ...p, host: e.target.value }))}
                  placeholder={t("monitor.server.placeholder.host")}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>{t("monitor.server.fields.port")} <span className="text-destructive">*</span></Label>
                <Input
                  type="number"
                  value={formData.port}
                  onChange={(e) => setFormData((p) => ({ ...p, port: Number(e.target.value) }))}
                  placeholder="22"
                />
              </div>
              <div className="space-y-1.5">
                <Label>{t("monitor.server.fields.username")} <span className="text-destructive">*</span></Label>
                <Input
                  value={formData.username}
                  onChange={(e) => setFormData((p) => ({ ...p, username: e.target.value }))}
                  placeholder="root"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>{t("monitor.server.fields.authType")}</Label>
                <Select
                  value={String(formData.authType)}
                  onValueChange={(v) => setFormData((p) => ({ ...p, authType: Number(v) }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">{t("monitor.server.authType.password")}</SelectItem>
                    <SelectItem value="2">{t("monitor.server.authType.rsaKey")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>{t("monitor.server.fields.status")}</Label>
                <div className="flex items-center gap-3 pt-2">
                  <Switch
                    checked={formData.status === 1}
                    onCheckedChange={(c) => setFormData((p) => ({ ...p, status: c ? 1 : 0 }))}
                  />
                  <span className="text-sm">{formData.status === 1 ? t("monitor.server.status.enabled") : t("monitor.server.status.disabled")}</span>
                </div>
              </div>
            </div>

            {formData.authType === 1 ? (
              <div className="space-y-1.5">
                <Label>{t("monitor.server.fields.password")}</Label>
                <Input
                  type="password"
                  value={formData.password}
                  onChange={(e) => setFormData((p) => ({ ...p, password: e.target.value }))}
                  placeholder={t("monitor.server.placeholder.passwordKeep")}
                />
              </div>
            ) : (
              <>
                <div className="space-y-1.5">
                  <Label>{t("monitor.server.fields.privateKey")}</Label>
                  <Textarea
                    value={formData.privateKey}
                    onChange={(e) => setFormData((p) => ({ ...p, privateKey: e.target.value }))}
                    placeholder="-----BEGIN RSA PRIVATE KEY-----"
                    rows={4}
                    className="font-mono text-xs"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>{t("monitor.server.fields.passphrase")}</Label>
                  <Input
                    type="password"
                    value={formData.passphrase}
                    onChange={(e) => setFormData((p) => ({ ...p, passphrase: e.target.value }))}
                    placeholder={t("common.optional")}
                  />
                </div>
              </>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>{t("monitor.server.fields.sort")}</Label>
                <Input
                  type="number"
                  value={formData.sort}
                  onChange={(e) => setFormData((p) => ({ ...p, sort: Number(e.target.value) }))}
                  placeholder="1"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>{t("monitor.server.fields.description")}</Label>
              <Textarea
                value={formData.description}
                onChange={(e) => setFormData((p) => ({ ...p, description: e.target.value }))}
                placeholder={t("monitor.server.placeholder.description")}
                rows={2}
              />
            </div>
          </div>

          <DialogFooter className="flex items-center justify-between border-t pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleTestTemp}
              disabled={isTestingTemp}
              className="text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50"
            >
              <Activity className={`mr-1.5 h-3.5 w-3.5 ${isTestingTemp ? "animate-pulse" : ""}`} />
              {t("monitor.server.actions.testTempConnection")}
            </Button>

            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setFormOpen(false)}>
                {t("common.actions.cancel")}
              </Button>
              <Button onClick={handleSubmit} disabled={createMutation.isPending || updateMutation.isPending}>
                {createMutation.isPending || updateMutation.isPending ? t("common.saving") : t("monitor.server.actions.saveConfig")}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation AlertDialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("monitor.server.confirm.deleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("monitor.server.confirm.deleteDesc", { name: deletingServer?.name })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.actions.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90"
              onClick={() => deletingServer && deleteMutation.mutate(deletingServer.id)}
            >
              {t("common.actions.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <SshTerminalDialog
        open={terminalOpen}
        onOpenChange={setTerminalOpen}
        serverId={terminalServer?.id || null}
        serverName={terminalServer?.name || ""}
      />
    </div>
    </TooltipProvider>
  )
}
