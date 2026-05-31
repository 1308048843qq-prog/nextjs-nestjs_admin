"use client"

import { useTranslation } from "react-i18next"
import type { SysConfigGroup, ConfigValue } from "@/types/system"
import {
  useConfigDraft,
  ConfigFormShell,
  FieldText,
  FieldNumber,
  FieldSwitch,
  FieldTextarea,
  FieldSecret,
  SECRET_MASK,
} from "../fields"

const MULTILINE = new Set(["notice", "siteDescription", "footerHtml", "body", "remark"])

/**
 * 兜底表单：仅编辑「配置值」的顶层原语字段（不再渲染分组元数据）。
 * 嵌套对象/数组以只读提示占位，待对应阶段的专用表单接管（邮件/短信/支付/微信等）。
 * 提交时整包回传 values，未编辑的嵌套结构原样保留，密文经后端 preserveSecrets 不丢失。
 */
export function GenericConfigForm({ group }: { group: SysConfigGroup }) {
  const { t } = useTranslation()
  const { values, setField, save, saving } = useConfigDraft<
    Record<string, ConfigValue>
  >(group, group.configValues)

  const labelFor = (k: string) => t(`system.config.f.${k}`, k)
  const entries = Object.entries(values)

  return (
    <ConfigFormShell
      onSave={save}
      saving={saving}
      description={group.remark || t(`system.config.groups.${group.groupCode}`, group.groupName)}
    >
      {entries.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          {t("system.config.emptyGroup")}
        </p>
      ) : null}
      {entries.map(([key, val]) => {
        const id = `${group.groupCode}-${key}`
        if (typeof val === "boolean") {
          return (
            <FieldSwitch
              key={key}
              id={id}
              label={labelFor(key)}
              checked={val}
              onChange={(v) => setField(key, v)}
            />
          )
        }
        if (typeof val === "number") {
          return (
            <FieldNumber
              key={key}
              id={id}
              label={labelFor(key)}
              value={val}
              onChange={(v) => setField(key, v)}
            />
          )
        }
        if (typeof val === "string") {
          if (val === SECRET_MASK) {
            return (
              <FieldSecret
                key={key}
                id={id}
                label={labelFor(key)}
                value={val}
                onChange={(v) => setField(key, v)}
              />
            )
          }
          if (MULTILINE.has(key)) {
            return (
              <FieldTextarea
                key={key}
                id={id}
                label={labelFor(key)}
                value={val}
                onChange={(v) => setField(key, v)}
              />
            )
          }
          return (
            <FieldText
              key={key}
              id={id}
              label={labelFor(key)}
              value={val}
              onChange={(v) => setField(key, v)}
            />
          )
        }
        // 对象 / 数组 —— 高级配置，专用表单后续接管。
        return (
          <div key={key} className="grid gap-1">
            <span className="text-sm font-medium">{labelFor(key)}</span>
            <p className="text-muted-foreground text-xs">
              {t("system.config.advancedHint")}
            </p>
          </div>
        )
      })}
    </ConfigFormShell>
  )
}
