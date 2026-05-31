"use client"

import { useState, useCallback } from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { sysFileConfigApi } from "@/lib/api"
import { useCurrentPageMeta } from "@/hooks/use-current-page-meta"
import { SectionPageLayout } from "@/components/layout/components/section-page-layout"
import type { SysFileConfig } from "@/types/system"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Plus, Edit, Trash2, RotateCcw, Search } from "lucide-react"
import { FileConfigTable } from "./components/file-config-table"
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
import { statusKey } from "@/lib/i18n-enums"

interface ConfigFormData {
  name: string
  storageType: string
  domain: string
  basePath: string
  bucketName: string
  accessKey: string
  secretKey: string
  endpoint: string
  region: string
  status: number
  remark: string
  master: number
}

const defaultFormData: ConfigFormData = {
  name: "",
  storageType: "s3",
  domain: "",
  basePath: "",
  bucketName: "",
  accessKey: "",
  secretKey: "",
  endpoint: "",
  region: "",
  status: 1,
  remark: "",
  master: 0,
}

export default function FileConfigPage() {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  // 查询参数与状态
  const [queryParams, setQueryParams] = useState({
    page: 1,
    pageSize: 10,
  })
  const [searchForm, setSearchForm] = useState({
    name: "",
    storageType: "",
    status: "",
  })

  // 弹窗与表单状态
  const [formOpen, setFormOpen] = useState(false)
  const [editingConfig, setEditingConfig] = useState<SysFileConfig | null>(null)
  const [formData, setFormData] = useState<ConfigFormData>(defaultFormData)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deletingConfig, setDeletingConfig] = useState<SysFileConfig | null>(null)

  // 获取数据
  const { data: result, isLoading } = useQuery({
    queryKey: ["sys-file-configs", queryParams, searchForm],
    queryFn: () => {
      const params: Record<string, unknown> = { ...queryParams }
      if (searchForm.name) params.name = searchForm.name
      if (searchForm.storageType && searchForm.storageType !== "all") {
        params.storageType = searchForm.storageType
      }
      if (searchForm.status && searchForm.status !== "all") {
        params.status = Number(searchForm.status)
      }
      return sysFileConfigApi.list(params)
    },
  })

  const items: SysFileConfig[] = result?.items || result?.data?.items || []
  const total = result?.total || result?.data?.total || 0

  // Mutations
  const createMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => sysFileConfigApi.create(data),
    onSuccess: () => {
      toast.success(t("system.fileConfig.msg.createSuccess"))
      setFormOpen(false)
      queryClient.invalidateQueries({ queryKey: ["sys-file-configs"] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.createFail")),
  })

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Record<string, unknown> }) =>
      sysFileConfigApi.update(id, data),
    onSuccess: () => {
      toast.success(t("system.fileConfig.msg.updateSuccess"))
      setFormOpen(false)
      setEditingConfig(null)
      queryClient.invalidateQueries({ queryKey: ["sys-file-configs"] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.updateFail")),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => sysFileConfigApi.remove(id),
    onSuccess: () => {
      toast.success(t("system.fileConfig.msg.deleteSuccess"))
      setDeleteDialogOpen(false)
      queryClient.invalidateQueries({ queryKey: ["sys-file-configs"] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.deleteFail")),
  })

  const setMasterMutation = useMutation({
    mutationFn: (id: number) => sysFileConfigApi.setMaster(id),
    onSuccess: () => {
      toast.success(t("system.fileConfig.msg.setMasterSuccess"))
      queryClient.invalidateQueries({ queryKey: ["sys-file-configs"] })
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.actionFail")),
  })

  // 行动处理器
  const handleSearch = useCallback(() => {
    setQueryParams((p) => ({ ...p, page: 1 }))
  }, [])

  const handleReset = useCallback(() => {
    setSearchForm({ name: "", storageType: "", status: "" })
    setQueryParams({ page: 1, pageSize: 10 })
  }, [])

  const handleAdd = useCallback(() => {
    setEditingConfig(null)
    setFormData(defaultFormData)
    setFormOpen(true)
  }, [])

  const handleEdit = useCallback((config: SysFileConfig) => {
    setEditingConfig(config)
    setFormData({
      name: config.name,
      storageType: config.storageType,
      domain: config.domain || "",
      basePath: config.basePath || "",
      bucketName: config.bucketName || "",
      accessKey: config.accessKey || "",
      secretKey: config.secretKey || "",
      endpoint: config.endpoint || "",
      region: config.region || "",
      status: config.status,
      remark: config.remark || "",
      master: config.master,
    })
    setFormOpen(true)
  }, [])

  const handleSubmit = useCallback(() => {
    if (!formData.name) {
      toast.error(t("system.fileConfig.validation.nameRequired"))
      return
    }
    if (!formData.storageType) {
      toast.error(t("system.fileConfig.validation.storageTypeRequired"))
      return
    }

    const data: Record<string, unknown> = {
      name: formData.name,
      storageType: formData.storageType,
      domain: formData.domain || undefined,
      basePath: formData.basePath || undefined,
      bucketName: formData.bucketName || undefined,
      accessKey: formData.accessKey || undefined,
      secretKey: formData.secretKey || undefined,
      endpoint: formData.endpoint || undefined,
      region: formData.region || undefined,
      status: formData.status,
      remark: formData.remark || undefined,
      master: formData.master,
    }

    if (editingConfig) {
      updateMutation.mutate({ id: editingConfig.id, data })
    } else {
      createMutation.mutate(data)
    }
  }, [formData, editingConfig, createMutation, updateMutation, t])

  const { icon: PageIcon, title: pageTitle } = useCurrentPageMeta()

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title icon={PageIcon}>{pageTitle}</SectionPageLayout.Title>
      <SectionPageLayout.Actions>
        <Button onClick={handleAdd} size="sm">
          <Plus className="mr-1.5 h-4 w-4" />
          {t("system.fileConfig.add")}
        </Button>
      </SectionPageLayout.Actions>
      <SectionPageLayout.Content>
        <div className="space-y-4">
        {/* 搜索框 */}
        <div className="bg-card flex flex-wrap items-center gap-4 rounded-lg border p-4">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium shrink-0">{t("system.fileConfig.fields.name")}:</span>
            <Input
              placeholder={t("common.inputPlaceholder")}
              value={searchForm.name}
              onChange={(e) =>
                setSearchForm((p) => ({ ...p, name: e.target.value }))
              }
              onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              className="h-9 w-48"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium shrink-0">{t("system.fileConfig.fields.storageType")}:</span>
            <Select
              value={searchForm.storageType}
              onValueChange={(v) =>
                setSearchForm((p) => ({ ...p, storageType: v ?? "" }))
              }
            >
              <SelectTrigger className="h-9 w-36">
                <SelectValue placeholder={t("common.status.all")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("common.status.all")}</SelectItem>
                <SelectItem value="s3">Amazon S3</SelectItem>
                <SelectItem value="aliyun">Aliyun OSS</SelectItem>
                <SelectItem value="minio">MinIO</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium shrink-0">{t("common.statusLabel")}:</span>
            <Select
              value={searchForm.status}
              onValueChange={(v) =>
                setSearchForm((p) => ({ ...p, status: v ?? "" }))
              }
            >
              <SelectTrigger className="h-9 w-32">
                <SelectValue placeholder={t("common.status.all")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("common.status.all")}</SelectItem>
                <SelectItem value="1">{t("common.status.normal")}</SelectItem>
                <SelectItem value="0">{t("common.status.disabled")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" onClick={handleSearch} className="h-9">
              <Search className="mr-1 h-3.5 w-3.5" />
              {t("common.actions.search")}
            </Button>
            <Button size="sm" variant="outline" onClick={handleReset} className="h-9">
              <RotateCcw className="mr-1 h-3.5 w-3.5" />
              {t("common.actions.reset")}
            </Button>
          </div>
        </div>

        {/* 表格 */}
        <FileConfigTable
          items={items}
          total={total}
          isLoading={isLoading}
          queryParams={queryParams}
          setQueryParams={setQueryParams}
          onEdit={handleEdit}
          onDelete={(config) => {
            setDeletingConfig(config)
            setDeleteDialogOpen(true)
          }}
          onSetMaster={(id) => setMasterMutation.mutate(id)}
        />
      </div>

      {/* 新增/编辑模态框 */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-[550px]">
          <DialogHeader>
            <DialogTitle>
              {editingConfig ? t("system.fileConfig.edit") : t("system.fileConfig.add")}
            </DialogTitle>
            <DialogDescription>
              {editingConfig ? t("system.fileConfig.editDesc") : t("system.fileConfig.addDesc")}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="mb-1.5 block">
                  {t("system.fileConfig.fields.name")} <span className="text-destructive">*</span>
                </Label>
                <Input
                  value={formData.name}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, name: e.target.value }))
                  }
                  placeholder={t("common.inputPlaceholder")}
                />
              </div>
              <div>
                <Label className="mb-1.5 block">
                  {t("system.fileConfig.fields.storageType")} <span className="text-destructive">*</span>
                </Label>
                <Select
                  value={formData.storageType}
                  onValueChange={(v) =>
                    setFormData((p) => ({ ...p, storageType: v || "s3" }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="s3">Amazon S3</SelectItem>
                    <SelectItem value="aliyun">Aliyun OSS</SelectItem>
                    <SelectItem value="minio">MinIO</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="mb-1.5 block">{t("system.fileConfig.fields.endpoint")}</Label>
                <Input
                  value={formData.endpoint}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, endpoint: e.target.value }))
                  }
                  placeholder="https://s3.amazonaws.com"
                />
              </div>
              <div>
                <Label className="mb-1.5 block">{t("system.fileConfig.fields.bucketName")}</Label>
                <Input
                  value={formData.bucketName}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, bucketName: e.target.value }))
                  }
                  placeholder="nextjs-admin"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="mb-1.5 block">{t("system.fileConfig.fields.accessKey")}</Label>
                <Input
                  value={formData.accessKey}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, accessKey: e.target.value }))
                  }
                  placeholder="AK..."
                />
              </div>
              <div>
                <Label className="mb-1.5 block">{t("system.fileConfig.fields.secretKey")}</Label>
                <Input
                  type="password"
                  value={formData.secretKey}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, secretKey: e.target.value }))
                  }
                  placeholder="SK..."
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="mb-1.5 block">{t("system.fileConfig.fields.region")}</Label>
                <Input
                  value={formData.region}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, region: e.target.value }))
                  }
                  placeholder="us-east-1"
                />
              </div>
              <div>
                <Label className="mb-1.5 block">{t("system.fileConfig.fields.domain")}</Label>
                <Input
                  value={formData.domain}
                  onChange={(e) =>
                    setFormData((p) => ({ ...p, domain: e.target.value }))
                  }
                  placeholder="https://cdn.example.com"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="mb-1.5 block">{t("system.fileConfig.fields.status")}</Label>
                <div className="flex items-center gap-3 pt-2">
                  <Switch
                    checked={formData.status === 1}
                    onCheckedChange={(c) =>
                      setFormData((p) => ({ ...p, status: c ? 1 : 0 }))
                    }
                  />
                  <span className="text-sm">{t(statusKey(formData.status))}</span>
                </div>
              </div>
            </div>

            <div>
              <Label className="mb-1.5 block">{t("system.fileConfig.fields.remark")}</Label>
              <Input
                value={formData.remark}
                onChange={(e) =>
                  setFormData((p) => ({ ...p, remark: e.target.value }))
                }
                placeholder={t("common.inputPlaceholder")}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setFormOpen(false)}>
              {t("common.actions.cancel")}
            </Button>
            <Button onClick={handleSubmit} disabled={createMutation.isPending || updateMutation.isPending}>
              {createMutation.isPending || updateMutation.isPending ? t("common.saving") : t("common.actions.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 删除确认 AlertDialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("common.confirmDeleteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>
              {t("common.confirmDelete")} {t("system.fileConfig.fields.name")}: {deletingConfig?.name}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.actions.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90"
              onClick={() => deletingConfig && deleteMutation.mutate(deletingConfig.id)}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? t("common.deleting") : t("common.confirmDeleteTitle")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
