"use client"

import { useTranslation } from "react-i18next"
import { useRouter } from "next/navigation"
import { useQuery } from "@tanstack/react-query"
import { ArrowRight, HardDrive, CheckCircle2, XCircle } from "lucide-react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { sysFileConfigApi } from "@/api/file"
import type { ConfigFormProps } from "../registry"

/**
 * 存储组：从 SysFileConfig 拉取实际配置摘要，跳转到「文件配置」模块做完整管理。
 * 口径统一：配置中心展示 → 文件配置模块管理，数据源唯一。
 */
export function StorageForm(_props: ConfigFormProps) {
  const { t } = useTranslation()
  const router = useRouter()

  const { data: result, isLoading } = useQuery({
    queryKey: ["sys-file-config"],
    queryFn: () => sysFileConfigApi.list({ page: 1, pageSize: 100 }),
  })

  const configs: Array<{
    id: number
    name: string
    storageType: string
    master: number
    status: number
    bucketName?: string | null
    endpoint?: string | null
    domain?: string | null
  }> = result?.list ?? []

  const storageTypeLabel = (type: string) => {
    return t(`system.config.storage.type.${type}`, type)
  }

  return (
    <Card className="w-full">
      <CardContent className="space-y-4 pt-6">
        <p className="text-muted-foreground text-sm">
          {t("system.config.intro.storage")}
        </p>

        {isLoading ? (
          <div className="text-muted-foreground py-4 text-center text-sm">
            {t("common.loading")}
          </div>
        ) : configs.length === 0 ? (
          <div className="flex items-center gap-3 rounded-lg border border-dashed p-4">
            <HardDrive className="text-muted-foreground h-8 w-8 shrink-0" />
            <div className="flex-1">
              <p className="text-sm font-medium">
                {t("system.config.storage.title")}
              </p>
              <p className="text-muted-foreground text-xs">
                {t("system.config.storage.desc")}
              </p>
            </div>
            <Button size="sm" onClick={() => router.push("/system/file-config")}>
              {t("system.config.storage.goto")}
              <ArrowRight className="ml-1.5 h-4 w-4" />
            </Button>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground text-xs">
                {t("system.config.storage.configCount", { count: configs.length })}
              </span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => router.push("/system/file-config")}
              >
                {t("system.config.storage.goto")}
                <ArrowRight className="ml-1.5 h-4 w-4" />
              </Button>
            </div>
            {configs.map((c) => (
              <div
                key={c.id}
                className="flex items-center gap-3 rounded-lg border p-3"
              >
                <HardDrive className="text-muted-foreground h-5 w-5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{c.name}</span>
                    <Badge variant="outline" className="text-xs">
                      {storageTypeLabel(c.storageType)}
                    </Badge>
                    {c.master === 1 && (
                      <Badge variant="default" className="text-xs">
                        {t("system.config.master")}
                      </Badge>
                    )}
                    {c.status === 1 ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
                    ) : (
                      <XCircle className="h-3.5 w-3.5 text-muted-foreground" />
                    )}
                  </div>
                  <p className="text-muted-foreground truncate text-xs">
                    {c.bucketName && <span>{c.bucketName}</span>}
                    {c.endpoint && <span> · {c.endpoint}</span>}
                    {c.domain && <span> · {c.domain}</span>}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
