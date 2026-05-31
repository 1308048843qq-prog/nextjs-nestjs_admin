"use client"

import { useTranslation } from "react-i18next"
import { useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { KeyRound } from "lucide-react"
import type { SysConfigGroup } from "@/types/system"
import { cryptoApi } from "@/api/auth"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  useConfigDraft,
  ConfigFormShell,
  FormSection,
  FieldSwitch,
  FieldSelect,
  FieldNumber,
  FieldSecret,
  TestButton,
} from "../fields"

const DEFAULTS = {
  encryptEnabled: true,
  encryptScope: "partial",
  encryptPublicKey: "",
  encryptPrivateKey: "",
  tokenTtlMinutes: 1440,
  rememberMeTtlMinutes: 10080,
  singleLogin: false,
  disableDevtool: false,
}

export function SecurityForm({ group }: { group: SysConfigGroup }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { values, setField, save, saving } = useConfigDraft(group, DEFAULTS)
  const f = (k: string) => t(`system.config.f.${k}`)

  // 一键重新生成 RSA 密钥对：后端持久化新密钥并失效缓存，前端即时刷新公钥展示。
  const handleGenKey = async () => {
    try {
      const res = await cryptoApi.regenerateKey()
      setField("encryptPublicKey", res.publicKey)
      toast.success(t("system.config.hint.genKeySuccess"))
      queryClient.invalidateQueries({ queryKey: ["sys-config"] })
      queryClient.invalidateQueries({ queryKey: ["public-config"] })
    } catch (err) {
      const e = err as { response?: { data?: { message?: string } } }
      toast.error(e?.response?.data?.message || t("common.updateFail"))
    }
  }

  return (
    <ConfigFormShell
      onSave={save}
      saving={saving}
      description={t("system.config.intro.security")}
      actions={
        <TestButton
          label={t("system.config.actions.genKey")}
          icon={<KeyRound className="mr-1.5 h-3.5 w-3.5" />}
          onTest={handleGenKey}
        />
      }
    >
      <FormSection title={t("system.config.sections.transport")}>
        <FieldSwitch
          id="encryptEnabled"
          label={f("encryptEnabled")}
          hint={t("system.config.hint.encryptEnabled")}
          checked={values.encryptEnabled}
          onChange={(v) => setField("encryptEnabled", v)}
        />
        <FieldSelect
          id="encryptScope"
          label={f("encryptScope")}
          value={values.encryptScope}
          onChange={(v) => setField("encryptScope", v)}
          options={[
            { value: "partial", label: t("system.config.opt.scope.partial") },
            { value: "full", label: t("system.config.opt.scope.full") },
          ]}
        />
        {/* 公钥非密文，只读展示（私钥经掩码，仅可覆盖写入）。一键重新生成在安全运维中提供。 */}
        <div className="grid gap-2">
          <Label htmlFor="encryptPublicKey">{f("encryptPublicKey")}</Label>
          <Textarea
            id="encryptPublicKey"
            readOnly
            rows={3}
            value={values.encryptPublicKey}
            className="font-mono text-xs"
          />
          <p className="text-muted-foreground text-xs">
            {t("system.config.hint.publicKey")}
          </p>
        </div>
        <FieldSecret
          id="encryptPrivateKey"
          label={f("encryptPrivateKey")}
          hint={t("system.config.hint.privateKey")}
          value={values.encryptPrivateKey}
          onChange={(v) => setField("encryptPrivateKey", v)}
        />
      </FormSection>

      <FormSection title={t("system.config.sections.session")}>
        <FieldNumber
          id="tokenTtlMinutes"
          label={f("tokenTtlMinutes")}
          hint={t("system.config.hint.tokenTtl")}
          value={values.tokenTtlMinutes}
          min={1}
          onChange={(v) => setField("tokenTtlMinutes", v)}
        />
        <FieldNumber
          id="rememberMeTtlMinutes"
          label={f("rememberMeTtlMinutes")}
          hint={t("system.config.hint.rememberMeTtl")}
          value={values.rememberMeTtlMinutes}
          min={1}
          onChange={(v) => setField("rememberMeTtlMinutes", v)}
        />
        <FieldSwitch
          id="singleLogin"
          label={f("singleLogin")}
          hint={t("system.config.hint.singleLogin")}
          checked={values.singleLogin}
          onChange={(v) => setField("singleLogin", v)}
        />
        <FieldSwitch
          id="disableDevtool"
          label={f("disableDevtool")}
          hint={t("system.config.hint.disableDevtool")}
          checked={values.disableDevtool}
          onChange={(v) => setField("disableDevtool", v)}
        />
      </FormSection>
    </ConfigFormShell>
  )
}
