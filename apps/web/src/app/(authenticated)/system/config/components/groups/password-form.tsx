"use client"

import { useTranslation } from "react-i18next"
import type { SysConfigGroup } from "@/types/system"
import {
  useConfigDraft,
  ConfigFormShell,
  FormSection,
  FieldNumber,
  FieldSwitch,
} from "../fields"

const DEFAULTS = {
  minLength: 6,
  maxLength: 32,
  requireUppercase: false,
  requireLowercase: false,
  requireNumber: false,
  requireSpecial: false,
  expireDays: 0,
}

export function PasswordForm({ group }: { group: SysConfigGroup }) {
  const { t } = useTranslation()
  const { values, setField, save, saving } = useConfigDraft(group, DEFAULTS)
  const f = (k: string) => t(`system.config.f.${k}`)

  return (
    <ConfigFormShell
      onSave={save}
      saving={saving}
      description={t("system.config.intro.password")}
    >
      <FormSection title={t("system.config.sections.length")}>
        <FieldNumber
          id="pwd-minLength"
          label={f("minLength")}
          value={values.minLength}
          min={1}
          max={64}
          onChange={(v) => setField("minLength", v)}
        />
        <FieldNumber
          id="pwd-maxLength"
          label={f("maxLength")}
          value={values.maxLength}
          min={1}
          max={128}
          onChange={(v) => setField("maxLength", v)}
        />
        <FieldNumber
          id="pwd-expireDays"
          label={f("expireDays")}
          hint={t("system.config.hint.expireDays")}
          value={values.expireDays}
          min={0}
          onChange={(v) => setField("expireDays", v)}
        />
      </FormSection>

      <FormSection title={t("system.config.sections.complexity")}>
        <FieldSwitch
          id="pwd-requireUppercase"
          label={f("requireUppercase")}
          checked={values.requireUppercase}
          onChange={(v) => setField("requireUppercase", v)}
        />
        <FieldSwitch
          id="pwd-requireLowercase"
          label={f("requireLowercase")}
          checked={values.requireLowercase}
          onChange={(v) => setField("requireLowercase", v)}
        />
        <FieldSwitch
          id="pwd-requireNumber"
          label={f("requireNumber")}
          checked={values.requireNumber}
          onChange={(v) => setField("requireNumber", v)}
        />
        <FieldSwitch
          id="pwd-requireSpecial"
          label={f("requireSpecial")}
          checked={values.requireSpecial}
          onChange={(v) => setField("requireSpecial", v)}
        />
      </FormSection>
    </ConfigFormShell>
  )
}
