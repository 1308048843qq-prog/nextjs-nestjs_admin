"use client"

import * as React from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { Slider } from "@/components/ui/slider"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select"
import { storageApi } from "@/lib/api"
import { ImageIcon, Loader2, Upload } from "lucide-react"

/* eslint-disable react-refresh/only-export-components */
export {
  useConfigDraft,
  ConfigFormShell,
  FormSection,
} from "./config-form-shell"
/* eslint-enable react-refresh/only-export-components */

/** 掩码占位符，与后端 config.defaults.ts 的 SECRET_MASK 保持一致。 */
export const SECRET_MASK = "••••••"

export interface SelectOption {
  value: string
  label: React.ReactNode
}

/** 通用字段行：默认上下排布（标签在上）；inline 时左右排布（适合开关）。 */
function FieldRow({
  htmlFor,
  label,
  hint,
  inline = false,
  children,
}: {
  htmlFor?: string
  label: React.ReactNode
  hint?: React.ReactNode
  inline?: boolean
  children: React.ReactNode
}) {
  if (inline) {
    return (
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-0.5">
          <Label htmlFor={htmlFor}>{label}</Label>
          {hint ? (
            <p className="text-muted-foreground text-xs">{hint}</p>
          ) : null}
        </div>
        <div className="pt-0.5">{children}</div>
      </div>
    )
  }
  return (
    <div className="grid gap-2">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {hint ? <p className="text-muted-foreground text-xs">{hint}</p> : null}
    </div>
  )
}

export function FieldText({
  id,
  label,
  value,
  onChange,
  placeholder,
  hint,
}: {
  id: string
  label: React.ReactNode
  value: string
  onChange: (v: string) => void
  placeholder?: string
  hint?: React.ReactNode
}) {
  return (
    <FieldRow htmlFor={id} label={label} hint={hint}>
      <Input
        id={id}
        value={value ?? ""}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </FieldRow>
  )
}

export function FieldNumber({
  id,
  label,
  value,
  onChange,
  min,
  max,
  hint,
  placeholder,
}: {
  id: string
  label: React.ReactNode
  value: number
  onChange: (v: number) => void
  min?: number
  max?: number
  hint?: React.ReactNode
  placeholder?: string
}) {
  return (
    <FieldRow htmlFor={id} label={label} hint={hint}>
      <Input
        id={id}
        type="number"
        min={min}
        max={max}
        placeholder={placeholder}
        value={Number.isFinite(value) ? String(value) : ""}
        onChange={(e) => {
          const n = Number(e.target.value)
          onChange(Number.isNaN(n) ? 0 : n)
        }}
      />
    </FieldRow>
  )
}

export function FieldSwitch({
  id,
  label,
  checked,
  onChange,
  hint,
}: {
  id: string
  label: React.ReactNode
  checked: boolean
  onChange: (v: boolean) => void
  hint?: React.ReactNode
}) {
  return (
    <FieldRow htmlFor={id} label={label} hint={hint} inline>
      <Switch id={id} checked={!!checked} onCheckedChange={onChange} />
    </FieldRow>
  )
}

export function FieldTextarea({
  id,
  label,
  value,
  onChange,
  rows = 3,
  hint,
  placeholder,
}: {
  id: string
  label: React.ReactNode
  value: string
  onChange: (v: string) => void
  rows?: number
  hint?: React.ReactNode
  placeholder?: string
}) {
  return (
    <FieldRow htmlFor={id} label={label} hint={hint}>
      <Textarea
        id={id}
        rows={rows}
        value={value ?? ""}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </FieldRow>
  )
}

export function FieldSelect({
  id,
  label,
  value,
  onChange,
  options,
  hint,
}: {
  id: string
  label: React.ReactNode
  value: string
  onChange: (v: string) => void
  options: SelectOption[]
  hint?: React.ReactNode
}) {
  return (
    <FieldRow htmlFor={id} label={label} hint={hint}>
      <Select value={value ?? ""} onValueChange={(v) => onChange(v ?? "")}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((o) => (
            <SelectItem key={o.value} value={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </FieldRow>
  )
}

export function FieldSlider({
  id,
  label,
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  hint,
  format,
}: {
  id: string
  label: React.ReactNode
  value: number
  onChange: (v: number) => void
  min?: number
  max?: number
  step?: number
  hint?: React.ReactNode
  format?: (v: number) => React.ReactNode
}) {
  return (
    <FieldRow
      htmlFor={id}
      hint={hint}
      label={
        <span className="flex items-center justify-between gap-2">
          <span>{label}</span>
          <span className="text-muted-foreground tabular-nums text-xs">
            {format ? format(value) : value}
          </span>
        </span>
      }
    >
      <Slider
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={(next: unknown) => {
          const v = Array.isArray(next) ? next[0] : next
          onChange(typeof v === "number" ? v : 0)
        }}
      />
    </FieldRow>
  )
}

/**
 * 密文字段：GET 时后端回显掩码 `••••••`，此处显示为空 + 占位提示，用户输入新值才覆盖；
 * 留空提交则后端 preserveSecrets 保留旧值。
 */
export function FieldSecret({
  id,
  label,
  value,
  onChange,
  hint,
}: {
  id: string
  label: React.ReactNode
  value: string
  onChange: (v: string) => void
  hint?: React.ReactNode
}) {
  const { t } = useTranslation()
  const isMasked = value === SECRET_MASK
  return (
    <FieldRow
      htmlFor={id}
      label={label}
      hint={hint ?? (isMasked ? t("system.config.hint.secretSet") : undefined)}
    >
      <Input
        id={id}
        type="password"
        autoComplete="new-password"
        value={isMasked ? "" : (value ?? "")}
        placeholder={
          isMasked
            ? t("system.config.hint.secretKeep")
            : t("system.config.hint.secretPlaceholder")
        }
        onChange={(e) => onChange(e.target.value)}
      />
    </FieldRow>
  )
}

/** Logo 上传：预览 + 选择文件经 storageApi 上传 + 也可直接填 URL。 */
export function FieldLogoUpload({
  id,
  label,
  value,
  onChange,
  hint,
}: {
  id: string
  label: React.ReactNode
  value: string
  onChange: (v: string) => void
  hint?: React.ReactNode
}) {
  const { t } = useTranslation()
  const inputRef = React.useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = React.useState(false)

  const handleFile = async (file?: File) => {
    if (!file) return
    try {
      setUploading(true)
      const res = await storageApi.upload(file)
      onChange(res.url)
      toast.success(t("system.config.hint.uploadSuccess"))
    } catch (err) {
      const e = err as { response?: { data?: { message?: string } } }
      toast.error(e?.response?.data?.message || t("common.updateFail"))
    } finally {
      setUploading(false)
    }
  }

  return (
    <FieldRow htmlFor={id} label={label} hint={hint}>
      <div className="flex items-center gap-3">
        <div className="bg-muted flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md border">
          {value ? (
            <img
              src={value}
              alt="logo"
              className="h-full w-full object-contain"
            />
          ) : (
            <ImageIcon className="text-muted-foreground h-5 w-5" />
          )}
        </div>
        <div className="flex-1 space-y-2">
          <Input
            id={id}
            value={value ?? ""}
            placeholder="/logo.png"
            onChange={(e) => onChange(e.target.value)}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={uploading}
            onClick={() => inputRef.current?.click()}
          >
            {uploading ? (
              <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="mr-1.5 h-3.5 w-3.5" />
            )}
            {uploading ? t("common.saving") : t("system.config.actions.upload")}
          </Button>
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0])}
          />
        </div>
      </div>
    </FieldRow>
  )
}

/** 异步「测试 / 执行」按钮：自带 loading 态。供邮件/短信/推送/支付/密钥等测试用。 */
export function TestButton({
  label,
  onTest,
  icon,
  variant = "outline",
}: {
  label: React.ReactNode
  onTest: () => Promise<unknown>
  icon?: React.ReactNode
  variant?: "outline" | "secondary" | "default"
}) {
  const [loading, setLoading] = React.useState(false)
  const run = async () => {
    if (loading) return
    try {
      setLoading(true)
      await onTest()
    } finally {
      setLoading(false)
    }
  }
  return (
    <Button type="button" variant={variant} size="sm" disabled={loading} onClick={run}>
      {loading ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : icon}
      {label}
    </Button>
  )
}
