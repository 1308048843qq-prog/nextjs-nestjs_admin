"use client"

import { useTranslation } from "react-i18next"
import type { SysConfigGroup } from "@/types/system"
import {
  useConfigDraft,
  ConfigFormShell,
  FieldSwitch,
  FieldText,
} from "../fields"

const DEFAULTS = {
  enabled: true,
  verifyEmail: false,
  verifyPhone: false,
  defaultRole: "common",
  needAudit: true,
}

export function RegisterForm({ group }: { group: SysConfigGroup }) {
  const { t } = useTranslation()
  const { values, setField, save, saving } = useConfigDraft(group, DEFAULTS)
  const f = (k: string) => t(`system.config.f.${k}`)

  return (
    <ConfigFormShell
      onSave={save}
      saving={saving}
      description={t("system.config.intro.register")}
    >
      <FieldSwitch
        id="reg-enabled"
        label={f("registerEnabled")}
        hint={t("system.config.hint.registerEnabled")}
        checked={values.enabled}
        onChange={(v) => setField("enabled", v)}
      />
      <FieldSwitch
        id="reg-needAudit"
        label={f("needAudit")}
        hint={t("system.config.hint.needAudit")}
        checked={values.needAudit}
        onChange={(v) => setField("needAudit", v)}
      />
      <FieldSwitch
        id="reg-verifyEmail"
        label={f("verifyEmail")}
        checked={values.verifyEmail}
        onChange={(v) => setField("verifyEmail", v)}
      />
      <FieldSwitch
        id="reg-verifyPhone"
        label={f("verifyPhone")}
        checked={values.verifyPhone}
        onChange={(v) => setField("verifyPhone", v)}
      />
      <FieldText
        id="reg-defaultRole"
        label={f("defaultRole")}
        hint={t("system.config.hint.defaultRole")}
        value={values.defaultRole}
        onChange={(v) => setField("defaultRole", v)}
      />
    </ConfigFormShell>
  )
}
