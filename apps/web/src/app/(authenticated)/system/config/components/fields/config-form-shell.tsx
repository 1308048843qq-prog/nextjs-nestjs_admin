"use client"

import * as React from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { sysConfigApi } from "@/lib/api"
import type { SysConfigGroup, ConfigValue } from "@/types/system"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Save } from "lucide-react"

/**
 * 配置草稿 + 保存。与原版一致：编辑页提交的只是「配置值」(configValues)，
 * 绝不回传分组表自身的元数据（groupName/sort/status/remark）——这正是当前
 * 重写版被诟病「把分组名称/排序当配置项编辑」的根因。
 */
// eslint-disable-next-line react-refresh/only-export-components
export function useConfigDraft<T extends Record<string, ConfigValue>>(
  group: SysConfigGroup,
  defaults: T,
) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [values, setValues] = React.useState<T>(() => ({
    ...defaults,
    ...(group.configValues as Partial<T>),
  }))

  const prevConfigValuesRef = React.useRef(group.configValues)
  React.useEffect(() => {
    if (prevConfigValuesRef.current !== group.configValues) {
      prevConfigValuesRef.current = group.configValues
      setValues({ ...defaults, ...(group.configValues as Partial<T>) })
    }
  }, [group.configValues, defaults])

  const setField = React.useCallback(
    <K extends keyof T>(key: K, value: T[K]) =>
      setValues((prev) => ({ ...prev, [key]: value })),
    [],
  )

  const mutation = useMutation({
    mutationFn: () =>
      sysConfigApi.updateGroup(group.groupCode, { configValues: values }),
    onSuccess: () => {
      toast.success(t("system.config.saveSuccess"))
      // 后端保存后已使分组缓存失效；前端同步刷新相关查询。
      queryClient.invalidateQueries({ queryKey: ["sys-config"] })
      queryClient.invalidateQueries({ queryKey: ["public-config"] })
    },
    onError: (err: { response?: { data?: { message?: string } } }) =>
      toast.error(err?.response?.data?.message || t("common.updateFail")),
  })

  return {
    values,
    setField,
    setValues,
    save: () => mutation.mutate(),
    saving: mutation.isPending,
  }
}

/** 表单外壳：统一卡片容器 + 右下角保存按钮（可附加额外操作，如「测试」「生成密钥」）。 */
export function ConfigFormShell({
  description,
  children,
  onSave,
  saving,
  actions,
}: {
  description?: React.ReactNode
  children: React.ReactNode
  onSave: () => void
  saving: boolean
  actions?: React.ReactNode
}) {
  const { t } = useTranslation()
  return (
    <Card className="w-full">
      <CardContent className="space-y-6 pt-6">
        {description ? (
          <p className="text-muted-foreground text-sm">{description}</p>
        ) : null}
        {children}
        <div className="flex flex-wrap items-center justify-end gap-2 border-t pt-4">
          {actions}
          <Button size="sm" onClick={onSave} disabled={saving}>
            <Save className="mr-1.5 h-4 w-4" />
            {saving ? t("common.saving") : t("common.actions.save")}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

/** 分节标题，用于把一组相关字段聚合在一起（如安全组的「加密」「会话」两节）。 */
export function FormSection({
  title,
  children,
}: {
  title: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <div className="space-y-4">
      <h3 className="text-foreground/80 border-b pb-1.5 text-sm font-semibold">
        {title}
      </h3>
      <div className="space-y-4">{children}</div>
    </div>
  )
}
