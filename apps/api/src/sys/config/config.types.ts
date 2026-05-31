/**
 * 系统配置各分组的强类型定义（后端本地，apps/api 不依赖 @repo/shared）。
 * 这些接口供 SystemConfigService 的 typed getter 返回，业务侧据此消费配置。
 */

export type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

export type JsonObject = Record<string, JsonValue>;

/** system —— 站点品牌与水印 */
export interface SystemConfigValues {
  siteName: string;
  siteDescription: string;
  logo: string;
  copyright: string;
  icp: string;
  watermarkEnabled: boolean;
  /** username | username_time | sitename | custom */
  watermarkType: string;
  watermarkOpacity: number;
  watermarkCustomText: string;
  notice: string;
  footerHtml: string;
  version: string;
}

/** register —— 注册策略 */
export interface RegisterConfigValues {
  enabled: boolean;
  verifyEmail: boolean;
  verifyPhone: boolean;
  defaultRole: string;
  needAudit: boolean;
}

/** login —— 登录策略 */
export interface LoginConfigValues {
  captchaEnabled: boolean;
  /** image | slider | sms */
  captchaType: string;
  maxRetryCount: number;
  /** 锁定时长（分钟） */
  lockTime: number;
  rememberMe: boolean;
}

/** password —— 密码强度策略 */
export interface PasswordConfigValues {
  minLength: number;
  maxLength: number;
  requireUppercase: boolean;
  requireLowercase: boolean;
  requireNumber: boolean;
  requireSpecial: boolean;
  /** 0 表示永不过期 */
  expireDays: number;
}

/** security —— 加密 + JWT 等价项（已丢弃 Sa-Token 框架特有开关） */
export interface SecurityConfigValues {
  encryptEnabled: boolean;
  /** partial | full */
  encryptScope: string;
  encryptPublicKey: string;
  encryptPrivateKey: string;
  /** 访问令牌有效期（分钟） */
  tokenTtlMinutes: number;
  /** 勾选「记住我」后的令牌有效期（分钟） */
  rememberMeTtlMinutes: number;
  /** 单设备登录：新登录踢掉旧会话 */
  singleLogin: boolean;
  /** 前端禁用开发者工具 */
  disableDevtool: boolean;
}

/** email —— SMTP */
export interface EmailConfigValues {
  enabled: boolean;
  host: string;
  port: number;
  secure: boolean;
  username: string;
  password: string;
  from: string;
  fromName: string;
}

export interface EmailTemplateItem {
  code: string;
  subject: string;
  body: string;
}

/** emailTemplate —— 邮件模板集合 */
export interface EmailTemplateConfigValues {
  templates: EmailTemplateItem[];
}

/** sms —— 多服务商短信 */
export interface SmsConfigValues {
  enabled: boolean;
  /** console | aliyun | tencent */
  provider: string;
  signName: string;
  aliyun: { accessKeyId: string; accessKeySecret: string };
  tencent: { secretId: string; secretKey: string; sdkAppId: string };
  templates: { verifyCode: string; resetPassword: string; notice: string };
}

export interface WebhookProviderValues {
  enabled: boolean;
  webhook: string;
  secret: string;
}

/** push —— Webhook 消息推送 */
export interface PushConfigValues {
  dingtalk: WebhookProviderValues;
  feishu: WebhookProviderValues;
  wechatWork: WebhookProviderValues;
}

export interface OAuthProviderValues {
  enabled: boolean;
  clientId: string;
  clientSecret: string;
}

/** thirdParty —— 第三方登录 */
export interface ThirdPartyConfigValues {
  github: OAuthProviderValues;
  gitee: OAuthProviderValues;
  google: OAuthProviderValues;
}

/** payment —— 支付 */
export interface PaymentConfigValues {
  /** console | alipay | wechatpay */
  provider: string;
  alipay: {
    enabled: boolean;
    appId: string;
    privateKey: string;
    alipayPublicKey: string;
    notifyUrl: string;
  };
  wechatPay: {
    enabled: boolean;
    mchId: string;
    appId: string;
    apiV3Key: string;
    privateKey: string;
    certSerialNo: string;
    notifyUrl: string;
  };
}

export interface WechatMenuButton {
  type?: string;
  name: string;
  key?: string;
  url?: string;
  appid?: string;
  pagepath?: string;
  sub_button?: WechatMenuButton[];
}

/** wechatMp —— 微信公众号 */
export interface WechatMpConfigValues {
  enabled: boolean;
  appId: string;
  appSecret: string;
  token: string;
  aesKey: string;
  menu: WechatMenuButton[];
}

/** wechatMiniProgram —— 微信小程序 */
export interface WechatMiniProgramConfigValues {
  enabled: boolean;
  appId: string;
  appSecret: string;
}

/**
 * 公开配置（无需登录，供登录/注册页消费）。
 * 严格不包含任何密文（SMTP 密码、RSA 私钥、各 provider 密钥）。
 */
export interface PublicConfig {
  system: {
    siteName: string;
    siteDescription: string;
    logo: string;
    watermarkEnabled: boolean;
    watermarkType: string;
    watermarkOpacity: number;
    watermarkCustomText: string;
    notice: string;
    footerHtml: string;
    icp: string;
    copyright: string;
    version: string;
  };
  login: {
    captchaEnabled: boolean;
    captchaType: string;
    rememberMe: boolean;
  };
  register: {
    enabled: boolean;
    verifyEmail: boolean;
    verifyPhone: boolean;
    needAudit: boolean;
  };
  password: {
    minLength: number;
    maxLength: number;
    requireUppercase: boolean;
    requireLowercase: boolean;
    requireNumber: boolean;
    requireSpecial: boolean;
  };
  security: {
    encryptEnabled: boolean;
    disableDevtool: boolean;
  };
}
