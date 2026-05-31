"use client"

import { useState } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { Send } from "lucide-react"
import type { SysConfigGroup } from "@/types/system"
import { emailApi } from "@/api/email"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  useConfigDraft,
  ConfigFormShell,
  FormSection,
  FieldText,
  FieldNumber,
  FieldSwitch,
  FieldSecret,
  TestButton,
} from "../fields"

const DEFAULTS = {
  enabled: false,
  host: "",
  port: 465,
  secure: true,
  username: "",
  password: "",
  from: "",
  fromName: "",
}

export function EmailForm({ group }: { group: SysConfigGroup }) {
  const { t } = useTranslation()
  const { values, setField, save, saving } = useConfigDraft(group, DEFAULTS)
  const f = (k: string) => t(`system.config.f.${k}`)
  const [testTo, setTestTo] = useState("")

  // 测试邮件读取的是「已保存」的服务端配置，故需先保存再测试。
  const handleTest = async () => {
    if (!testTo.trim()) {
      toast.error(t("system.config.email.enterTestRecipient"))
      return
    }
    try {
      const res = await emailApi.test(testTo.trim())
      toast.success(
        res.mode === "json"
          ? t("system.config.email.testJsonMode")
          : t("system.config.email.testSent"),
      )
    } catch (err) {
      const e = err as { response?: { data?: { message?: string } } }
      toast.error(e?.response?.data?.message || t("common.updateFail"))
    }
  }

  return (
    <ConfigFormShell
      onSave={save}
      saving={saving}
      description={t("system.config.intro.email")}
    >
      <FormSection title={t("system.config.sections.smtp")}>
        <FieldSwitch
          id="enabled"
          label={f("emailEnabled")}
          hint={t("system.config.hint.emailEnabled")}
          checked={values.enabled}
          onChange={(v) => setField("enabled", v)}
        />
        <FieldText
          id="host"
          label={f("host")}
          value={values.host}
          placeholder="smtp.example.com"
          onChange={(v) => setField("host", v)}
        />
        <FieldNumber
          id="port"
          label={f("port")}
          value={values.port}
          min={1}
          max={65535}
          onChange={(v) => setField("port", v)}
        />
        <FieldSwitch
          id="secure"
          label={f("secure")}
          hint={t("system.config.hint.emailSecure")}
          checked={values.secure}
          onChange={(v) => setField("secure", v)}
        />
        <FieldText
          id="username"
          label={f("username")}
          value={values.username}
          onChange={(v) => setField("username", v)}
        />
        <FieldSecret
          id="password"
          label={f("password")}
          value={values.password}
          onChange={(v) => setField("password", v)}
        />
      </FormSection>

      <FormSection title={t("system.config.sections.sender")}>
        <FieldText
          id="from"
          label={f("from")}
          value={values.from}
          placeholder="noreply@example.com"
          hint={t("system.config.hint.emailFrom")}
          onChange={(v) => setField("from", v)}
        />
        <FieldText
          id="fromName"
          label={f("fromName")}
          value={values.fromName}
          onChange={(v) => setField("fromName", v)}
        />
      </FormSection>

      <FormSection title={t("system.config.sections.test")}>
        <div className="grid gap-2">
          <Label htmlFor="emailTestTo">
            {t("system.config.email.testRecipient")}
          </Label>
          <div className="flex items-center gap-2">
            <Input
              id="emailTestTo"
              type="email"
              className="flex-1"
              placeholder={t("system.config.email.enterTestRecipient")}
              value={testTo}
              onChange={(e) => setTestTo(e.target.value)}
            />
            <TestButton
              label={t("system.config.actions.sendTest")}
              icon={<Send className="mr-1.5 h-3.5 w-3.5" />}
              onTest={handleTest}
            />
          </div>
          <p className="text-muted-foreground text-xs">
            {t("system.config.hint.emailTestHint")}
          </p>
        </div>
      </FormSection>
    </ConfigFormShell>
  )
}
