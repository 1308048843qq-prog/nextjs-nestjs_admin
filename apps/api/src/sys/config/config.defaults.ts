/**
 * 系统配置「单一事实来源」：
 * - 14 个分组的默认值（运行时与种子共用，二者永不漂移）
 * - 分组元数据（名称/图标/排序）供种子使用
 * - 密文字段定义 + 掩码/保留逻辑（GET 掩码、保存时若仍为掩码则保留旧值）
 */
import type { JsonObject, JsonValue } from "./config.types";

export const GROUP = {
  SYSTEM: "system",
  REGISTER: "register",
  LOGIN: "login",
  PASSWORD: "password",
  SECURITY: "security",
  EMAIL: "email",
  EMAIL_TEMPLATE: "emailTemplate",
  SMS: "sms",
  STORAGE: "storage",
  PUSH: "push",
  THIRD_PARTY: "thirdParty",
  PAYMENT: "payment",
  WECHAT_MP: "wechatMp",
  WECHAT_MINI: "wechatMiniProgram",
} as const;

export interface ConfigGroupDescriptor {
  groupCode: string;
  groupName: string;
  groupIcon: string;
  sort: number;
  remark: string;
  defaults: JsonObject;
}

/** 有序的分组描述（种子按此创建/补齐 14 组） */
export const CONFIG_GROUPS: ConfigGroupDescriptor[] = [
  {
    groupCode: GROUP.SYSTEM,
    groupName: "系统设置",
    groupIcon: "Settings",
    sort: 1,
    remark: "站点品牌与水印",
    defaults: {
      siteName: "alanbulan-admin",
      siteDescription: "现代化企业管理后台脚手架",
      logo: "/logo.png",
      copyright: "",
      icp: "",
      watermarkEnabled: true,
      watermarkType: "username",
      watermarkOpacity: 0.08,
      watermarkCustomText: "",
      notice: "",
      footerHtml: "",
      version: "v1.0.0",
    },
  },
  {
    groupCode: GROUP.REGISTER,
    groupName: "注册设置",
    groupIcon: "UserPlus",
    sort: 2,
    remark: "用户自助注册策略",
    defaults: {
      enabled: true,
      verifyEmail: false,
      verifyPhone: false,
      defaultRole: "common",
      needAudit: true,
    },
  },
  {
    groupCode: GROUP.LOGIN,
    groupName: "登录设置",
    groupIcon: "LogIn",
    sort: 3,
    remark: "登录认证策略",
    defaults: {
      captchaEnabled: true,
      captchaType: "image",
      maxRetryCount: 5,
      lockTime: 30,
      rememberMe: true,
    },
  },
  {
    groupCode: GROUP.PASSWORD,
    groupName: "密码设置",
    groupIcon: "KeyRound",
    sort: 4,
    remark: "密码强度策略",
    defaults: {
      minLength: 6,
      maxLength: 32,
      requireUppercase: false,
      requireLowercase: false,
      requireNumber: false,
      requireSpecial: false,
      expireDays: 0,
    },
  },
  {
    groupCode: GROUP.SECURITY,
    groupName: "安全设置",
    groupIcon: "ShieldCheck",
    sort: 5,
    remark: "传输加密与令牌策略",
    defaults: {
      encryptEnabled: true,
      encryptScope: "partial",
      encryptPublicKey: "",
      encryptPrivateKey: "",
      tokenTtlMinutes: 1440,
      rememberMeTtlMinutes: 10080,
      singleLogin: false,
      disableDevtool: false,
    },
  },
  {
    groupCode: GROUP.EMAIL,
    groupName: "邮件设置",
    groupIcon: "Mail",
    sort: 6,
    remark: "SMTP 发件配置",
    defaults: {
      enabled: false,
      host: "",
      port: 465,
      secure: true,
      username: "",
      password: "",
      from: "",
      fromName: "alanbulan-admin",
    },
  },
  {
    groupCode: GROUP.EMAIL_TEMPLATE,
    groupName: "邮件模板",
    groupIcon: "FileText",
    sort: 7,
    remark: "邮件正文模板",
    defaults: {
      templates: [
        {
          code: "verifyCode",
          subject: "【alanbulan-admin】验证码",
          body: "您的验证码是 {code}，{expire} 分钟内有效，请勿泄露。",
        },
        {
          code: "resetPassword",
          subject: "【alanbulan-admin】重置密码",
          body: "您正在重置密码，验证码为 {code}。若非本人操作请忽略。",
        },
        {
          code: "welcome",
          subject: "欢迎加入 {siteName}",
          body: "你好 {username}，欢迎加入 {siteName}！",
        },
      ],
    },
  },
  {
    groupCode: GROUP.SMS,
    groupName: "短信设置",
    groupIcon: "MessageSquare",
    sort: 8,
    remark: "短信服务商配置",
    defaults: {
      enabled: false,
      provider: "console",
      signName: "",
      aliyun: { accessKeyId: "", accessKeySecret: "" },
      tencent: { secretId: "", secretKey: "", sdkAppId: "" },
      templates: { verifyCode: "", resetPassword: "", notice: "" },
    },
  },
  {
    groupCode: GROUP.STORAGE,
    groupName: "存储设置",
    groupIcon: "HardDrive",
    sort: 9,
    remark: "对象存储（见文件配置）",
    defaults: {},
  },
  {
    groupCode: GROUP.PUSH,
    groupName: "推送设置",
    groupIcon: "Send",
    sort: 10,
    remark: "Webhook 消息推送",
    defaults: {
      dingtalk: { enabled: false, webhook: "", secret: "" },
      feishu: { enabled: false, webhook: "", secret: "" },
      wechatWork: { enabled: false, webhook: "", secret: "" },
    },
  },
  {
    groupCode: GROUP.THIRD_PARTY,
    groupName: "第三方登录",
    groupIcon: "Github",
    sort: 11,
    remark: "OAuth 第三方登录",
    defaults: {
      github: { enabled: false, clientId: "", clientSecret: "" },
      gitee: { enabled: false, clientId: "", clientSecret: "" },
      google: { enabled: false, clientId: "", clientSecret: "" },
    },
  },
  {
    groupCode: GROUP.PAYMENT,
    groupName: "支付设置",
    groupIcon: "Wallet",
    sort: 12,
    remark: "支付渠道配置",
    defaults: {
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
    },
  },
  {
    groupCode: GROUP.WECHAT_MP,
    groupName: "微信公众号",
    groupIcon: "MessageCircle",
    sort: 13,
    remark: "公众号配置与菜单",
    defaults: {
      enabled: false,
      appId: "",
      appSecret: "",
      token: "",
      aesKey: "",
      menu: [],
    },
  },
  {
    groupCode: GROUP.WECHAT_MINI,
    groupName: "微信小程序",
    groupIcon: "Smartphone",
    sort: 14,
    remark: "小程序配置",
    defaults: {
      enabled: false,
      appId: "",
      appSecret: "",
    },
  },
];

/** code -> 默认值 的映射（运行时合并用） */
export const CONFIG_DEFAULTS: Record<string, JsonObject> = Object.fromEntries(
  CONFIG_GROUPS.map((g) => [g.groupCode, g.defaults]),
);

/**
 * 各分组的密文字段（点路径）。
 * 用途：GET 时掩码、保存时若值仍为掩码则保留旧值、组装 public config 时剔除。
 */
export const SECRET_KEYS: Record<string, string[]> = {
  [GROUP.SECURITY]: ["encryptPrivateKey"],
  [GROUP.EMAIL]: ["password"],
  [GROUP.SMS]: ["aliyun.accessKeySecret", "tencent.secretKey"],
  [GROUP.PUSH]: ["dingtalk.secret", "feishu.secret", "wechatWork.secret"],
  [GROUP.THIRD_PARTY]: [
    "github.clientSecret",
    "gitee.clientSecret",
    "google.clientSecret",
  ],
  [GROUP.PAYMENT]: [
    "alipay.privateKey",
    "wechatPay.apiV3Key",
    "wechatPay.privateKey",
  ],
  [GROUP.WECHAT_MP]: ["appSecret", "aesKey"],
  [GROUP.WECHAT_MINI]: ["appSecret"],
};

/** 掩码占位符。前端只写不回显，回传该值表示「不修改」。 */
export const SECRET_MASK = "••••••";

// ----------------- 点路径读写 + 深合并 + 掩码/保留 -----------------

function isPlainObject(v: unknown): v is JsonObject {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function getPath(obj: JsonObject, path: string): JsonValue | undefined {
  const parts = path.split(".");
  let cur: JsonValue | undefined = obj;
  for (const p of parts) {
    if (!isPlainObject(cur)) return undefined;
    cur = cur[p];
  }
  return cur;
}

function setPath(obj: JsonObject, path: string, value: JsonValue): void {
  const parts = path.split(".");
  let cur: JsonObject = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const key = parts[i];
    if (!isPlainObject(cur[key])) cur[key] = {};
    cur = cur[key] as JsonObject;
  }
  cur[parts[parts.length - 1]] = value;
}

/** 深合并：override 覆盖 base，普通对象递归合并，数组整体替换。 */
export function deepMerge<T extends JsonObject>(base: T, override: JsonObject): T {
  const out: JsonObject = { ...base };
  for (const [k, v] of Object.entries(override)) {
    const b = out[k];
    if (isPlainObject(v) && isPlainObject(b)) {
      out[k] = deepMerge(b, v);
    } else {
      out[k] = v;
    }
  }
  return out as T;
}

/** 返回深拷贝并把密文字段掩码（仅当原值非空）。用于 GET 回显。 */
export function maskSecrets(groupCode: string, values: JsonObject): JsonObject {
  const secrets = SECRET_KEYS[groupCode];
  if (!secrets || secrets.length === 0) return values;
  const clone = structuredClone(values);
  for (const path of secrets) {
    const cur = getPath(clone, path);
    if (typeof cur === "string" && cur.length > 0) {
      setPath(clone, path, SECRET_MASK);
    }
  }
  return clone;
}

/**
 * 保存时保留密文：若传入的密文字段缺失、为空串或仍是掩码占位符，
 * 则沿用已存储的旧值，避免把真实密钥覆盖成掩码。
 */
export function preserveSecrets(
  groupCode: string,
  incoming: JsonObject,
  existing: JsonObject,
): JsonObject {
  const secrets = SECRET_KEYS[groupCode];
  if (!secrets || secrets.length === 0) return incoming;
  const out = structuredClone(incoming);
  for (const path of secrets) {
    const next = getPath(out, path);
    const isUnchanged =
      next === undefined || next === "" || next === SECRET_MASK;
    if (isUnchanged) {
      const old = getPath(existing, path);
      if (old !== undefined) setPath(out, path, old);
    }
  }
  return out;
}
