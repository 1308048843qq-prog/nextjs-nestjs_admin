"use client"

import { useState } from "react"
import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { RefreshCw, Send } from "lucide-react"
import type { SysConfigGroup } from "@/types/system"
import { smsApi, type SmsLogItem } from "@/api/sms"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from "@/components/ui/tooltip"
import {
  useConfigDraft,
  ConfigFormShell,
  FormSection,
  FieldText,
  FieldSwitch,
  FieldSelect,
  FieldSecret,
  TestButton,
} from "../fields"

const DEFAULTS = {
  enabled: false,
  provider: "console",
  signName: "",
  aliyun: { accessKeyId: "", accessKeySecret: "" },
  tencent: { secretId: "", secretKey: "", sdkAppId: "" },
  templates: { verifyCode: "", resetPassword: "", notice: "" },
}

function StatusBadge({ status }: { status: number }) {
  const { t } = useTranslation()
  const map: Record<number, [string, string]> = {
    0: ["statusSending", "bg-muted text-muted-foreground"],
    1: [
      "statusSuccess",
      "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
    ],
    2: [
      "statusFailed",
      "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
    ],
  }
  const [key, cls] = map[status] ?? map[0]
  return (
    <span className={`rounded px-1.5 py-0.5 text-xs ${cls}`}>
      {t(`system.config.sms.${key}`)}
    </span>
  )
}

export function SmsForm({ group }: { group: SysConfigGroup }) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const { values, setField, save, saving } = useConfigDraft(group, DEFAULTS)
  const f = (k: string) => t(`system.config.f.${k}`)
  const [testPhone, setTestPhone] = useState("")

  const setAliyun = (patch: Partial<typeof DEFAULTS.aliyun>) =>
    setField("aliyun", { ...values.aliyun, ...patch })
  const setTencent = (patch: Partial<typeof DEFAULTS.tencent>) =>
    setField("tencent", { ...values.tencent, ...patch })
  const setTemplates = (patch: Partial<typeof DEFAULTS.templates>) =>
    setField("templates", { ...values.templates, ...patch })

  const logsQuery = useQuery({
    queryKey: ["sms-logs"],
    queryFn: () => smsApi.logs({ pageSize: 10 }),
  })

  // 测试短信读取「已保存」的服务端配置，故需先保存再测试。
  const handleTest = async () => {
    if (!testPhone.trim()) {
      toast.error(t("system.config.sms.enterTestPhone"))
      return
    }
    try {
      const res = await smsApi.test(testPhone.trim())
      if (res.success) {
        toast.success(
          res.content
            ? `${t("system.config.sms.testSent")}：${res.content}`
            : t("system.config.sms.testSent"),
        )
      } else {
        toast.error(res.message || t("system.config.sms.testFail"))
      }
      queryClient.invalidateQueries({ queryKey: ["sms-logs"] })
    } catch (err) {
      const e = err as { response?: { data?: { message?: string } } }
      toast.error(e?.response?.data?.message || t("common.updateFail"))
    }
  }

  const logs: SmsLogItem[] = logsQuery.data?.items ?? []

  return (
    <TooltipProvider>
      <ConfigFormShell
        onSave={save}
        saving={saving}
        description={t("system.config.intro.sms")}
      >
        <FormSection title={t("system.config.sections.channel")}>
          <FieldSwitch
            id="sms-enabled"
            label={f("smsEnabled")}
            hint={t("system.config.hint.smsEnabled")}
            checked={values.enabled}
            onChange={(v) => setField("enabled", v)}
          />
          <FieldSelect
            id="sms-provider"
            label={f("provider")}
            hint={t("system.config.hint.smsProvider")}
            value={values.provider}
            onChange={(v) => setField("provider", v)}
            options={[
              { value: "console", label: t("system.config.opt.smsProvider.console") },
              { value: "aliyun", label: t("system.config.opt.smsProvider.aliyun") },
              { value: "tencent", label: t("system.config.opt.smsProvider.tencent") },
            ]}
          />
          <FieldText
            id="sms-signName"
            label={f("signName")}
            hint={t("system.config.hint.smsSignName")}
            value={values.signName}
            onChange={(v) => setField("signName", v)}
          />
        </FormSection>

        {values.provider === "aliyun" ? (
          <FormSection title={t("system.config.sections.credentials")}>
            <FieldText
              id="aliyun-akid"
              label={f("accessKeyId")}
              value={values.aliyun.accessKeyId}
              onChange={(v) => setAliyun({ accessKeyId: v })}
            />
            <FieldSecret
              id="aliyun-aksecret"
              label={f("accessKeySecret")}
              value={values.aliyun.accessKeySecret}
              onChange={(v) => setAliyun({ accessKeySecret: v })}
            />
          </FormSection>
        ) : null}

        {values.provider === "tencent" ? (
          <FormSection title={t("system.config.sections.credentials")}>
            <FieldText
              id="tencent-secretId"
              label={f("secretId")}
              value={values.tencent.secretId}
              onChange={(v) => setTencent({ secretId: v })}
            />
            <FieldSecret
              id="tencent-secretKey"
              label={f("secretKey")}
              value={values.tencent.secretKey}
              onChange={(v) => setTencent({ secretKey: v })}
            />
            <FieldText
              id="tencent-sdkAppId"
              label={f("sdkAppId")}
              value={values.tencent.sdkAppId}
              onChange={(v) => setTencent({ sdkAppId: v })}
            />
          </FormSection>
        ) : null}

        <FormSection title={t("system.config.sections.smsTemplates")}>
          <FieldText
            id="tpl-verifyCode"
            label={f("smsTplVerifyCode")}
            hint={t("system.config.hint.smsTemplate")}
            value={values.templates.verifyCode}
            onChange={(v) => setTemplates({ verifyCode: v })}
          />
          <FieldText
            id="tpl-resetPassword"
            label={f("smsTplResetPassword")}
            value={values.templates.resetPassword}
            onChange={(v) => setTemplates({ resetPassword: v })}
          />
          <FieldText
            id="tpl-notice"
            label={f("smsTplNotice")}
            value={values.templates.notice}
            onChange={(v) => setTemplates({ notice: v })}
          />
        </FormSection>

        <FormSection title={t("system.config.sections.test")}>
          <div className="grid gap-2">
            <Label htmlFor="sms-testPhone">
              {t("system.config.sms.testPhone")}
            </Label>
            <div className="flex items-center gap-2">
              <Input
                id="sms-testPhone"
                className="flex-1"
                placeholder={t("system.config.sms.enterTestPhone")}
                value={testPhone}
                onChange={(e) => setTestPhone(e.target.value)}
              />
              <TestButton
                label={t("system.config.actions.sendTest")}
                icon={<Send className="mr-1.5 h-3.5 w-3.5" />}
                onTest={handleTest}
              />
            </div>
            <p className="text-muted-foreground text-xs">
              {t("system.config.hint.smsTestHint")}
            </p>
          </div>
        </FormSection>

        <FormSection title={t("system.config.sections.records")}>
          <div className="flex justify-end">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => logsQuery.refetch()}
            >
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
              {t("system.config.sms.refresh")}
            </Button>
          </div>
          {logs.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              {t("system.config.sms.noLogs")}
            </p>
          ) : (
            <div className="overflow-x-auto rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("system.config.sms.colPhone")}</TableHead>
                    <TableHead>{t("system.config.sms.colProvider")}</TableHead>
                    <TableHead>{t("system.config.sms.colStatus")}</TableHead>
                    <TableHead>{t("system.config.sms.colContent")}</TableHead>
                    <TableHead>{t("system.config.sms.colTime")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="font-mono text-xs">
                        {log.phone}
                      </TableCell>
                      <TableCell className="text-xs">{log.provider}</TableCell>
                      <TableCell>
                        <StatusBadge status={log.status} />
                      </TableCell>
                      <TableCell className="text-muted-foreground max-w-[220px] truncate text-xs">
                        {log.content || log.resultMsg ? (
                          <Tooltip>
                            <TooltipTrigger className="cursor-default text-left max-w-full truncate block">
                              {log.content || log.resultMsg}
                            </TooltipTrigger>
                            <TooltipContent className="max-w-xs break-all">
                              {log.content || log.resultMsg}
                            </TooltipContent>
                          </Tooltip>
                        ) : (
                          "-"
                        )}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-xs">
                        {log.sendTime || log.createdAt
                          ? new Date(
                              log.sendTime || log.createdAt,
                            ).toLocaleString()
                          : "-"}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </FormSection>
      </ConfigFormShell>
    </TooltipProvider>
  )
}
