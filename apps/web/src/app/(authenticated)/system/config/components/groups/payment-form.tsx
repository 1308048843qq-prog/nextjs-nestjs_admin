"use client"

import { useState } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { CreditCard } from "lucide-react"
import type { SysConfigGroup } from "@/types/system"
import { paymentApi, type PaymentOrderResult } from "@/api/payment"
import {
  useConfigDraft,
  ConfigFormShell,
  FormSection,
  FieldSwitch,
  FieldSelect,
  FieldText,
  FieldSecret,
  TestButton,
} from "../fields"

const DEFAULTS = {
  provider: "console",
  alipay: {
    enabled: false,
    appId: "",
    privateKey: "",
    alipayPublicKey: "",
    notifyUrl: "",
  },
  wechatPay: {
    enabled: false,
    mchId: "",
    appId: "",
    apiV3Key: "",
    privateKey: "",
    certSerialNo: "",
    notifyUrl: "",
  },
}

export function PaymentForm({ group }: { group: SysConfigGroup }) {
  const { t } = useTranslation()
  const { values, setField, save, saving } = useConfigDraft(group, DEFAULTS)
  const f = (k: string) => t(`system.config.f.${k}`)
  const [result, setResult] = useState<PaymentOrderResult | null>(null)

  const setAlipay = (p: Partial<typeof DEFAULTS.alipay>) =>
    setField("alipay", { ...values.alipay, ...p })
  const setWechatPay = (p: Partial<typeof DEFAULTS.wechatPay>) =>
    setField("wechatPay", { ...values.wechatPay, ...p })

  const handleTest = async () => {
    try {
      const res = await paymentApi.testOrder({})
      setResult(res)
      if (res.success) toast.success(t("system.config.payment.orderCreated"))
      else toast.error(res.message || t("system.config.payment.orderFail"))
    } catch (err) {
      const e = err as { response?: { data?: { message?: string } } }
      toast.error(e?.response?.data?.message || t("common.updateFail"))
    }
  }

  return (
    <ConfigFormShell
      onSave={save}
      saving={saving}
      description={t("system.config.intro.payment")}
      actions={
        <TestButton
          label={t("system.config.payment.testOrder")}
          icon={<CreditCard className="mr-1.5 h-3.5 w-3.5" />}
          onTest={handleTest}
        />
      }
    >
      <FormSection title={t("system.config.sections.channel")}>
        <FieldSelect
          id="pay-provider"
          label={f("provider")}
          hint={t("system.config.hint.paymentProvider")}
          value={values.provider}
          onChange={(v) => setField("provider", v)}
          options={[
            { value: "console", label: t("system.config.opt.payProvider.console") },
            { value: "alipay", label: t("system.config.opt.payProvider.alipay") },
            { value: "wechatpay", label: t("system.config.opt.payProvider.wechatpay") },
          ]}
        />
      </FormSection>

      {values.provider === "alipay" ? (
        <FormSection title={t("system.config.opt.payProvider.alipay")}>
          <FieldSwitch
            id="alipay-enabled"
            label={f("payEnabled")}
            checked={values.alipay.enabled}
            onChange={(v) => setAlipay({ enabled: v })}
          />
          <FieldText
            id="alipay-appId"
            label={f("appId")}
            value={values.alipay.appId}
            onChange={(v) => setAlipay({ appId: v })}
          />
          <FieldSecret
            id="alipay-privateKey"
            label={f("appPrivateKey")}
            value={values.alipay.privateKey}
            onChange={(v) => setAlipay({ privateKey: v })}
          />
          <FieldText
            id="alipay-publicKey"
            label={f("alipayPublicKey")}
            value={values.alipay.alipayPublicKey}
            onChange={(v) => setAlipay({ alipayPublicKey: v })}
          />
          <FieldText
            id="alipay-notifyUrl"
            label={f("notifyUrl")}
            value={values.alipay.notifyUrl}
            onChange={(v) => setAlipay({ notifyUrl: v })}
          />
        </FormSection>
      ) : null}

      {values.provider === "wechatpay" ? (
        <FormSection title={t("system.config.opt.payProvider.wechatpay")}>
          <FieldSwitch
            id="wxpay-enabled"
            label={f("payEnabled")}
            checked={values.wechatPay.enabled}
            onChange={(v) => setWechatPay({ enabled: v })}
          />
          <FieldText
            id="wxpay-mchId"
            label={f("mchId")}
            value={values.wechatPay.mchId}
            onChange={(v) => setWechatPay({ mchId: v })}
          />
          <FieldText
            id="wxpay-appId"
            label={f("appId")}
            value={values.wechatPay.appId}
            onChange={(v) => setWechatPay({ appId: v })}
          />
          <FieldSecret
            id="wxpay-apiV3Key"
            label={f("apiV3Key")}
            value={values.wechatPay.apiV3Key}
            onChange={(v) => setWechatPay({ apiV3Key: v })}
          />
          <FieldSecret
            id="wxpay-privateKey"
            label={f("merchantPrivateKey")}
            value={values.wechatPay.privateKey}
            onChange={(v) => setWechatPay({ privateKey: v })}
          />
          <FieldText
            id="wxpay-certSerialNo"
            label={f("certSerialNo")}
            value={values.wechatPay.certSerialNo}
            onChange={(v) => setWechatPay({ certSerialNo: v })}
          />
          <FieldText
            id="wxpay-notifyUrl"
            label={f("notifyUrl")}
            value={values.wechatPay.notifyUrl}
            onChange={(v) => setWechatPay({ notifyUrl: v })}
          />
        </FormSection>
      ) : null}

      {result ? (
        <div className="bg-muted/40 space-y-1 rounded-md border p-3 text-xs">
          <p className="font-medium">
            {t("system.config.payment.lastOrder")}（{result.provider}）
          </p>
          <p className="text-muted-foreground">
            {t("system.config.payment.orderNo")}: {result.orderNo} · ¥
            {result.amount}
          </p>
          {result.codeUrl ? (
            <p className="text-muted-foreground break-all">
              codeUrl: {result.codeUrl}
            </p>
          ) : null}
          {result.message ? (
            <p className="text-muted-foreground">{result.message}</p>
          ) : null}
        </div>
      ) : null}
    </ConfigFormShell>
  )
}
