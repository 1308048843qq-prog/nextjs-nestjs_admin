"use client"

import { useTranslation } from "react-i18next"
import type { SysConfigGroup } from "@/types/system"
import {
  useConfigDraft,
  ConfigFormShell,
  FieldSwitch,
  FieldSelect,
  FieldNumber,
} from "../fields"

const DEFAULTS = {
  captchaEnabled: true,
  captchaType: "image",
  maxRetryCount: 5,
  lockTime: 30,
  rememberMe: true,
}

export function LoginForm({ group }: { group: SysConfigGroup }) {
  const { t } = useTranslation()
  const { values, setField, save, saving } = useConfigDraft(group, DEFAULTS)
  const f = (k: string) => t(`system.config.f.${k}`)

  return (
    <ConfigFormShell
      onSave={save}
      saving={saving}
      description={t("system.config.intro.login")}
    >
      <FieldSwitch
        id="captchaEnabled"
        label={f("captchaEnabled")}
        hint={t("system.config.hint.captchaEnabled")}
        checked={values.captchaEnabled}
        onChange={(v) => setField("captchaEnabled", v)}
      />
      <FieldSelect
        id="captchaType"
        label={f("captchaType")}
        value={values.captchaType}
        onChange={(v) => setField("captchaType", v)}
        options={[
          { value: "image", label: t("system.config.opt.captcha.image") },
          { value: "slider", label: t("system.config.opt.captcha.slider") },
          { value: "sms", label: t("system.config.opt.captcha.sms") },
        ]}
      />
      <FieldNumber
        id="maxRetryCount"
        label={f("maxRetryCount")}
        hint={t("system.config.hint.maxRetryCount")}
        value={values.maxRetryCount}
        min={0}
        max={20}
        onChange={(v) => setField("maxRetryCount", v)}
      />
      <FieldNumber
        id="lockTime"
        label={f("lockTime")}
        hint={t("system.config.hint.lockTime")}
        value={values.lockTime}
        min={0}
        max={1440}
        onChange={(v) => setField("lockTime", v)}
      />
      <FieldSwitch
        id="rememberMe"
        label={f("rememberMe")}
        hint={t("system.config.hint.rememberMe")}
        checked={values.rememberMe}
        onChange={(v) => setField("rememberMe", v)}
      />
    </ConfigFormShell>
  )
}
