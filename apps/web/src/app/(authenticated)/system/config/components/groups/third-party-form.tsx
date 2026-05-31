"use client"

import { useTranslation } from "react-i18next"
import type { SysConfigGroup } from "@/types/system"
import {
  useConfigDraft,
  ConfigFormShell,
  FormSection,
  FieldSwitch,
  FieldText,
  FieldSecret,
} from "../fields"

const DEFAULTS = {
  github: { enabled: false, clientId: "", clientSecret: "" },
  gitee: { enabled: false, clientId: "", clientSecret: "" },
  google: { enabled: false, clientId: "", clientSecret: "" },
}

type OAuthKey = "github" | "gitee" | "google"
const PROVIDERS: { key: OAuthKey; label: string }[] = [
  { key: "github", label: "GitHub" },
  { key: "gitee", label: "Gitee" },
  { key: "google", label: "Google" },
]

export function ThirdPartyForm({ group }: { group: SysConfigGroup }) {
  const { t } = useTranslation()
  const { values, setField, save, saving } = useConfigDraft(group, DEFAULTS)
  const f = (k: string) => t(`system.config.f.${k}`)

  const patch = (key: OAuthKey, p: Partial<typeof DEFAULTS.github>) =>
    setField(key, { ...values[key], ...p })

  return (
    <ConfigFormShell
      onSave={save}
      saving={saving}
      description={t("system.config.intro.thirdParty")}
    >
      {PROVIDERS.map(({ key, label }) => (
        <FormSection key={key} title={label}>
          <FieldSwitch
            id={`${key}-enabled`}
            label={f("oauthEnabled")}
            checked={values[key].enabled}
            onChange={(v) => patch(key, { enabled: v })}
          />
          <FieldText
            id={`${key}-clientId`}
            label={f("clientId")}
            value={values[key].clientId}
            onChange={(v) => patch(key, { clientId: v })}
          />
          <FieldSecret
            id={`${key}-clientSecret`}
            label={f("clientSecret")}
            value={values[key].clientSecret}
            onChange={(v) => patch(key, { clientSecret: v })}
          />
        </FormSection>
      ))}
    </ConfigFormShell>
  )
}
