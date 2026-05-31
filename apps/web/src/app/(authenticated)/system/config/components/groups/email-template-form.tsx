"use client"

import { useTranslation } from "react-i18next"
import { Plus, Trash2 } from "lucide-react"
import type { SysConfigGroup } from "@/types/system"
import { Button } from "@/components/ui/button"
import {
  useConfigDraft,
  ConfigFormShell,
  FieldText,
  FieldTextarea,
} from "../fields"

// 用 type（而非 interface）以获得隐式索引签名，从而可赋给 ConfigValue。
type EmailTemplateItem = {
  code: string
  subject: string
  body: string
}

const DEFAULTS = { templates: [] as EmailTemplateItem[] }

export function EmailTemplateForm({ group }: { group: SysConfigGroup }) {
  const { t } = useTranslation()
  const { values, setField, save, saving } = useConfigDraft(group, DEFAULTS)
  const f = (k: string) => t(`system.config.f.${k}`)
  const templates = (values.templates ?? []) as EmailTemplateItem[]

  const updateTpl = (i: number, patch: Partial<EmailTemplateItem>) =>
    setField(
      "templates",
      templates.map((tpl, idx) => (idx === i ? { ...tpl, ...patch } : tpl)),
    )
  const addTpl = () =>
    setField("templates", [...templates, { code: "", subject: "", body: "" }])
  const removeTpl = (i: number) =>
    setField(
      "templates",
      templates.filter((_, idx) => idx !== i),
    )

  return (
    <ConfigFormShell
      onSave={save}
      saving={saving}
      description={t("system.config.intro.emailTemplate")}
    >
      {templates.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          {t("system.config.email.noTemplates")}
        </p>
      ) : null}

      {templates.map((tpl, i) => (
        <div key={i} className="space-y-3 rounded-lg border p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium">
              {tpl.code || t("system.config.email.unnamedTemplate")}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-destructive hover:text-destructive"
              onClick={() => removeTpl(i)}
            >
              <Trash2 className="mr-1.5 h-3.5 w-3.5" />
              {t("common.actions.delete")}
            </Button>
          </div>
          <FieldText
            id={`tpl-code-${i}`}
            label={f("code")}
            value={tpl.code}
            placeholder="verifyCode"
            hint={t("system.config.hint.templateCode")}
            onChange={(v) => updateTpl(i, { code: v })}
          />
          <FieldText
            id={`tpl-subject-${i}`}
            label={f("subject")}
            value={tpl.subject}
            onChange={(v) => updateTpl(i, { subject: v })}
          />
          <FieldTextarea
            id={`tpl-body-${i}`}
            label={f("body")}
            rows={4}
            value={tpl.body}
            hint={t("system.config.hint.templateVars")}
            onChange={(v) => updateTpl(i, { body: v })}
          />
        </div>
      ))}

      <div>
        <Button type="button" variant="outline" size="sm" onClick={addTpl}>
          <Plus className="mr-1.5 h-4 w-4" />
          {t("system.config.actions.addTemplate")}
        </Button>
      </div>
    </ConfigFormShell>
  )
}
