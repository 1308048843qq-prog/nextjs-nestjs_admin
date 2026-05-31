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
  enabled: false,
  appId: "",
  appSecret: "",
}

export function WechatMiniProgramForm({ group }: { group: SysConfigGroup }) {
  const { t } = useTranslation()
  const { values, setField, save, saving } = useConfigDraft(group, DEFAULTS)
  const f = (k: string) => t(`system.config.f.${k}`)

  return (
    <ConfigFormShell
      onSave={save}
      saving={saving}
      description={t("system.config.intro.wechatMiniProgram")}
    >
      <FormSection title={t("system.config.sections.wechatBasic")}>
        <FieldSwitch
          id="mini-enabled"
          label={f("wechatEnabled")}
          checked={values.enabled}
          onChange={(v) => setField("enabled", v)}
        />
        <FieldText
          id="mini-appId"
          label={f("appId")}
          value={values.appId}
          onChange={(v) => setField("appId", v)}
        />
        <FieldSecret
          id="mini-appSecret"
          label={f("appSecret")}
          value={values.appSecret}
          onChange={(v) => setField("appSecret", v)}
        />
      </FormSection>
    </ConfigFormShell>
  )
}
