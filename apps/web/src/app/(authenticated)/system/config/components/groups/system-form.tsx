"use client"

import { useTranslation } from "react-i18next"
import type { SysConfigGroup } from "@/types/system"
import {
  useConfigDraft,
  ConfigFormShell,
  FormSection,
  FieldText,
  FieldTextarea,
  FieldSwitch,
  FieldSelect,
  FieldSlider,
  FieldLogoUpload,
} from "../fields"

const DEFAULTS = {
  siteName: "",
  siteDescription: "",
  logo: "",
  copyright: "",
  icp: "",
  version: "",
  watermarkEnabled: true,
  watermarkType: "username",
  watermarkOpacity: 0.08,
  watermarkCustomText: "",
  notice: "",
  footerHtml: "",
}

export function SystemForm({ group }: { group: SysConfigGroup }) {
  const { t } = useTranslation()
  const { values, setField, save, saving } = useConfigDraft(group, DEFAULTS)
  const f = (k: string) => t(`system.config.f.${k}`)

  return (
    <ConfigFormShell
      onSave={save}
      saving={saving}
      description={t("system.config.intro.system")}
    >
      <FormSection title={t("system.config.sections.brand")}>
        <FieldText
          id="siteName"
          label={f("siteName")}
          value={values.siteName}
          onChange={(v) => setField("siteName", v)}
        />
        <FieldText
          id="siteDescription"
          label={f("siteDescription")}
          value={values.siteDescription}
          onChange={(v) => setField("siteDescription", v)}
        />
        <FieldLogoUpload
          id="logo"
          label={f("logo")}
          value={values.logo}
          onChange={(v) => setField("logo", v)}
        />
        <FieldText
          id="copyright"
          label={f("copyright")}
          value={values.copyright}
          onChange={(v) => setField("copyright", v)}
        />
        <FieldText
          id="icp"
          label={f("icp")}
          value={values.icp}
          onChange={(v) => setField("icp", v)}
        />
        <FieldText
          id="version"
          label={t("system.config.f.version", "系统版本")}
          value={values.version}
          onChange={(v) => setField("version", v)}
        />
      </FormSection>

      <FormSection title={t("system.config.sections.notice")}>
        <FieldTextarea
          id="notice"
          label={f("notice")}
          value={values.notice}
          onChange={(v) => setField("notice", v)}
        />
        <FieldTextarea
          id="footerHtml"
          label={f("footerHtml")}
          value={values.footerHtml}
          onChange={(v) => setField("footerHtml", v)}
          hint={t("system.config.hint.footerHtml")}
        />
      </FormSection>

      <FormSection title={t("system.config.sections.watermark")}>
        <FieldSwitch
          id="watermarkEnabled"
          label={f("watermarkEnabled")}
          checked={values.watermarkEnabled}
          onChange={(v) => setField("watermarkEnabled", v)}
        />
        <FieldSelect
          id="watermarkType"
          label={f("watermarkType")}
          value={values.watermarkType}
          onChange={(v) => setField("watermarkType", v)}
          options={[
            { value: "username", label: t("system.config.opt.wm.username") },
            { value: "username_time", label: t("system.config.opt.wm.usernameTime") },
            { value: "sitename", label: t("system.config.opt.wm.sitename") },
            { value: "custom", label: t("system.config.opt.wm.custom") },
          ]}
        />
        {values.watermarkType === "custom" ? (
          <FieldText
            id="watermarkCustomText"
            label={f("watermarkCustomText")}
            value={values.watermarkCustomText}
            onChange={(v) => setField("watermarkCustomText", v)}
          />
        ) : null}
        <FieldSlider
          id="watermarkOpacity"
          label={f("watermarkOpacity")}
          value={values.watermarkOpacity}
          min={0.02}
          max={0.3}
          step={0.01}
          onChange={(v) => setField("watermarkOpacity", v)}
          format={(v) => `${Math.round(v * 100)}%`}
        />
      </FormSection>
    </ConfigFormShell>
  )
}
