"use client"

import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { Send } from "lucide-react"
import type { SysConfigGroup } from "@/types/system"
import { pushApi } from "@/api/push"
import {
  useConfigDraft,
  ConfigFormShell,
  FormSection,
  FieldSwitch,
  FieldText,
  FieldSecret,
  TestButton,
} from "../fields"

const DEFAULTS = {
  dingtalk: { enabled: false, webhook: "", secret: "" },
  feishu: { enabled: false, webhook: "", secret: "" },
  wechatWork: { enabled: false, webhook: "", secret: "" },
}

type Channel = "dingtalk" | "feishu" | "wechatWork"
const CHANNELS: { key: Channel; label: string; hasSecret: boolean }[] = [
  { key: "dingtalk", label: "钉钉", hasSecret: true },
  { key: "feishu", label: "飞书", hasSecret: true },
  { key: "wechatWork", label: "企业微信", hasSecret: false },
]

export function PushForm({ group }: { group: SysConfigGroup }) {
  const { t } = useTranslation()
  const { values, setField, save, saving } = useConfigDraft(group, DEFAULTS)
  const f = (k: string) => t(`system.config.f.${k}`)

  const patch = (key: Channel, p: Partial<typeof DEFAULTS.dingtalk>) =>
    setField(key, { ...values[key], ...p })

  const handleTest = async () => {
    try {
      const res = await pushApi.test()
      const failed = res.filter((r) => !r.success)
      if (failed.length > 0) {
        toast.error(
          failed.map((r) => `${r.channel}: ${r.message || "失败"}`).join("; "),
        )
      } else {
        toast.success(
          `${t("system.config.push.testSent")}（${res
            .map((r) => r.channel)
            .join(", ")}）`,
        )
      }
    } catch (err) {
      const e = err as { response?: { data?: { message?: string } } }
      toast.error(e?.response?.data?.message || t("common.updateFail"))
    }
  }

  return (
    <ConfigFormShell
      onSave={save}
      saving={saving}
      description={t("system.config.intro.push")}
      actions={
        <TestButton
          label={t("system.config.push.sendTest")}
          icon={<Send className="mr-1.5 h-3.5 w-3.5" />}
          onTest={handleTest}
        />
      }
    >
      {CHANNELS.map(({ key, label, hasSecret }) => (
        <FormSection key={key} title={label}>
          <FieldSwitch
            id={`${key}-enabled`}
            label={f("pushEnabled")}
            checked={values[key].enabled}
            onChange={(v) => patch(key, { enabled: v })}
          />
          <FieldText
            id={`${key}-webhook`}
            label={f("webhook")}
            hint={t("system.config.hint.webhook")}
            value={values[key].webhook}
            onChange={(v) => patch(key, { webhook: v })}
          />
          {hasSecret ? (
            <FieldSecret
              id={`${key}-secret`}
              label={f("webhookSecret")}
              hint={t("system.config.hint.webhookSecret")}
              value={values[key].secret}
              onChange={(v) => patch(key, { secret: v })}
            />
          ) : null}
        </FormSection>
      ))}
    </ConfigFormShell>
  )
}
