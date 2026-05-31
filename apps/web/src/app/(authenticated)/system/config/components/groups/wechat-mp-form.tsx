"use client"

import { useTranslation } from "react-i18next"
import { toast } from "sonner"
import { Plus, Send, Trash2 } from "lucide-react"
import type { SysConfigGroup, ConfigValue } from "@/types/system"
import { wechatApi } from "@/api/wechat"
import { Button } from "@/components/ui/button"
import {
  useConfigDraft,
  ConfigFormShell,
  FormSection,
  FieldSwitch,
  FieldText,
  FieldSecret,
  FieldSelect,
  TestButton,
} from "../fields"

/** 公众号菜单按钮（微信 schema）。父按钮含 sub_button、无 action。 */
type MenuButton = {
  name: string
  type?: string
  key?: string
  url?: string
  appid?: string
  pagepath?: string
  sub_button?: MenuButton[]
}

// menu 含可选字段，与 ConfigValue（不含 undefined）不兼容，故草稿里按 ConfigValue[]
// 存放，编辑时本地 as 成 MenuButton[]，回写时再 as 回去。
const DEFAULTS = {
  enabled: false,
  appId: "",
  appSecret: "",
  token: "",
  aesKey: "",
  menu: [] as ConfigValue[],
}

const MAX_TOP = 3
const MAX_SUB = 5

/** 切换按钮类型时重建为干净对象（剔除无关字段，贴合微信 schema）。 */
function rebuild(b: MenuButton, kind: string): MenuButton {
  if (kind === "submenu") return { name: b.name, sub_button: b.sub_button ?? [] }
  if (kind === "view") return { name: b.name, type: "view", url: b.url ?? "" }
  if (kind === "miniprogram")
    return {
      name: b.name,
      type: "miniprogram",
      appid: b.appid ?? "",
      pagepath: b.pagepath ?? "",
      url: b.url ?? "",
    }
  return { name: b.name, type: "click", key: b.key ?? "" }
}

const kindOf = (b: MenuButton) => (b.sub_button ? "submenu" : b.type || "click")

export function WechatMpForm({ group }: { group: SysConfigGroup }) {
  const { t } = useTranslation()
  const { values, setField, save, saving } = useConfigDraft(group, DEFAULTS)
  const f = (k: string) => t(`system.config.f.${k}`)

  const menu = (values.menu ?? []) as unknown as MenuButton[]
  const setMenu = (m: MenuButton[]) =>
    setField("menu", m as unknown as ConfigValue[])

  const updateTop = (i: number, next: MenuButton) =>
    setMenu(menu.map((b, idx) => (idx === i ? next : b)))
  const addTop = () => {
    if (menu.length >= MAX_TOP) {
      toast.error(t("system.config.wechat.maxTop", { n: MAX_TOP }))
      return
    }
    setMenu([...menu, { name: t("system.config.wechat.newMenu"), type: "click", key: "" }])
  }
  const removeTop = (i: number) => setMenu(menu.filter((_, idx) => idx !== i))

  const updateSub = (ti: number, si: number, next: MenuButton) => {
    const top = menu[ti]
    const subs = (top.sub_button ?? []).map((s, idx) => (idx === si ? next : s))
    updateTop(ti, { ...top, sub_button: subs })
  }
  const addSub = (ti: number) => {
    const top = menu[ti]
    const subs = top.sub_button ?? []
    if (subs.length >= MAX_SUB) {
      toast.error(t("system.config.wechat.maxSub", { n: MAX_SUB }))
      return
    }
    updateTop(ti, {
      ...top,
      sub_button: [...subs, { name: t("system.config.wechat.newSub"), type: "click", key: "" }],
    })
  }
  const removeSub = (ti: number, si: number) => {
    const top = menu[ti]
    updateTop(ti, {
      ...top,
      sub_button: (top.sub_button ?? []).filter((_, idx) => idx !== si),
    })
  }

  const handlePublish = async () => {
    try {
      const res = await wechatApi.publishMenu()
      if (res.success) toast.success(res.message || t("system.config.wechat.publishOk"))
      else toast.error(res.message || t("system.config.wechat.publishFail"))
    } catch (err) {
      const e = err as { response?: { data?: { message?: string } } }
      toast.error(e?.response?.data?.message || t("system.config.wechat.publishFail"))
    }
  }

  const leafTypeOptions = [
    { value: "click", label: t("system.config.wechat.typeClick") },
    { value: "view", label: t("system.config.wechat.typeView") },
    { value: "miniprogram", label: t("system.config.wechat.typeMini") },
  ]

  // 单个按钮的 action 字段（叶子按钮共用：顶级叶子 / 子按钮）。
  const renderAction = (
    b: MenuButton,
    idPrefix: string,
    onPatch: (p: Partial<MenuButton>) => void,
  ) => {
    if (b.type === "view")
      return (
        <FieldText
          id={`${idPrefix}-url`}
          label={f("menuUrl")}
          value={b.url ?? ""}
          onChange={(v) => onPatch({ url: v })}
        />
      )
    if (b.type === "miniprogram")
      return (
        <>
          <FieldText
            id={`${idPrefix}-appid`}
            label={f("menuAppId")}
            value={b.appid ?? ""}
            onChange={(v) => onPatch({ appid: v })}
          />
          <FieldText
            id={`${idPrefix}-pagepath`}
            label={f("menuPagePath")}
            value={b.pagepath ?? ""}
            onChange={(v) => onPatch({ pagepath: v })}
          />
          <FieldText
            id={`${idPrefix}-url`}
            label={f("menuUrl")}
            value={b.url ?? ""}
            onChange={(v) => onPatch({ url: v })}
          />
        </>
      )
    return (
      <FieldText
        id={`${idPrefix}-key`}
        label={f("menuKey")}
        value={b.key ?? ""}
        onChange={(v) => onPatch({ key: v })}
      />
    )
  }

  return (
    <ConfigFormShell
      onSave={save}
      saving={saving}
      description={t("system.config.intro.wechatMp")}
      actions={
        <TestButton
          label={t("system.config.wechat.publishMenu")}
          icon={<Send className="mr-1.5 h-3.5 w-3.5" />}
          onTest={handlePublish}
        />
      }
    >
      <FormSection title={t("system.config.sections.wechatBasic")}>
        <FieldSwitch
          id="mp-enabled"
          label={f("wechatEnabled")}
          checked={values.enabled}
          onChange={(v) => setField("enabled", v)}
        />
        <FieldText
          id="mp-appId"
          label={f("appId")}
          value={values.appId}
          onChange={(v) => setField("appId", v)}
        />
        <FieldSecret
          id="mp-appSecret"
          label={f("appSecret")}
          value={values.appSecret}
          onChange={(v) => setField("appSecret", v)}
        />
        <FieldText
          id="mp-token"
          label={f("wechatToken")}
          value={values.token}
          onChange={(v) => setField("token", v)}
        />
        <FieldSecret
          id="mp-aesKey"
          label={f("wechatAesKey")}
          value={values.aesKey}
          onChange={(v) => setField("aesKey", v)}
        />
      </FormSection>

      <FormSection title={t("system.config.sections.wechatMenu")}>
        <p className="text-muted-foreground text-xs">
          {t("system.config.hint.wechatMenu")}
        </p>
        {menu.map((top, ti) => {
          const kind = kindOf(top)
          return (
            <div key={ti} className="space-y-3 rounded-lg border p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium">
                  {top.name || t("system.config.wechat.unnamed")}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  onClick={() => removeTop(ti)}
                >
                  <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                  {t("common.actions.delete")}
                </Button>
              </div>
              <FieldText
                id={`top-${ti}-name`}
                label={f("menuName")}
                value={top.name}
                onChange={(v) => updateTop(ti, { ...top, name: v })}
              />
              <FieldSelect
                id={`top-${ti}-kind`}
                label={f("menuType")}
                value={kind}
                onChange={(v) => updateTop(ti, rebuild(top, v))}
                options={[
                  { value: "submenu", label: t("system.config.wechat.typeSubmenu") },
                  ...leafTypeOptions,
                ]}
              />
              {kind === "submenu" ? (
                <div className="border-muted space-y-3 border-l-2 pl-3">
                  {(top.sub_button ?? []).map((sub, si) => (
                    <div key={si} className="space-y-2 rounded-md border p-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-muted-foreground text-xs">
                          {sub.name || t("system.config.wechat.unnamed")}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive h-7"
                          onClick={() => removeSub(ti, si)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                      <FieldText
                        id={`sub-${ti}-${si}-name`}
                        label={f("menuName")}
                        value={sub.name}
                        onChange={(v) => updateSub(ti, si, { ...sub, name: v })}
                      />
                      <FieldSelect
                        id={`sub-${ti}-${si}-type`}
                        label={f("menuType")}
                        value={sub.type || "click"}
                        onChange={(v) => updateSub(ti, si, rebuild(sub, v))}
                        options={leafTypeOptions}
                      />
                      {renderAction(sub, `sub-${ti}-${si}`, (p) =>
                        updateSub(ti, si, { ...sub, ...p }),
                      )}
                    </div>
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => addSub(ti)}
                  >
                    <Plus className="mr-1.5 h-3.5 w-3.5" />
                    {t("system.config.wechat.addSub")}
                  </Button>
                </div>
              ) : (
                renderAction(top, `top-${ti}`, (p) =>
                  updateTop(ti, { ...top, ...p }),
                )
              )}
            </div>
          )
        })}
        <div>
          <Button type="button" variant="outline" size="sm" onClick={addTop}>
            <Plus className="mr-1.5 h-4 w-4" />
            {t("system.config.wechat.addTop")}
          </Button>
        </div>
      </FormSection>
    </ConfigFormShell>
  )
}
