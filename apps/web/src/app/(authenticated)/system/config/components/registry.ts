import type { ComponentType } from "react"
import type { SysConfigGroup } from "@/types/system"
import { SystemForm } from "./groups/system-form"
import { LoginForm } from "./groups/login-form"
import { SecurityForm } from "./groups/security-form"
import { RegisterForm } from "./groups/register-form"
import { PasswordForm } from "./groups/password-form"
import { EmailForm } from "./groups/email-form"
import { EmailTemplateForm } from "./groups/email-template-form"
import { SmsForm } from "./groups/sms-form"
import { PushForm } from "./groups/push-form"
import { PaymentForm } from "./groups/payment-form"
import { ThirdPartyForm } from "./groups/third-party-form"
import { WechatMpForm } from "./groups/wechat-mp-form"
import { WechatMiniProgramForm } from "./groups/wechat-miniprogram-form"
import { StorageForm } from "./groups/storage-form"

export type ConfigFormProps = { group: SysConfigGroup }

/**
 * 分组代码 -> 专用表单。未命中的分组回退到 GenericConfigForm。
 * 14 组全部具备专用表单（存储组链接到文件配置模块）。
 */
export const FORM_REGISTRY: Record<string, ComponentType<ConfigFormProps>> = {
  system: SystemForm,
  login: LoginForm,
  security: SecurityForm,
  register: RegisterForm,
  password: PasswordForm,
  email: EmailForm,
  emailTemplate: EmailTemplateForm,
  sms: SmsForm,
  push: PushForm,
  payment: PaymentForm,
  thirdParty: ThirdPartyForm,
  wechatMp: WechatMpForm,
  wechatMiniProgram: WechatMiniProgramForm,
  storage: StorageForm,
}
