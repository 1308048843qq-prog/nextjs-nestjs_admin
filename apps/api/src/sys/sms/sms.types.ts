import type { SmsConfigValues } from "../config/config.types";

/** 一次短信下发请求。 */
export interface SmsSendInput {
  phone: string;
  /** 业务模板键：verifyCode | resetPassword | notice */
  templateKey: string;
  /** 模板变量，如 { code: "1234", expire: "5" } */
  params: Record<string, string>;
  /** 审计：短信类型（verify_code/test/...） */
  smsType?: string;
  /** 审计：业务场景（login/register/test/...） */
  bizType?: string;
  userId?: number;
  ip?: string;
  tenantId?: number;
}

export interface SmsSendResult {
  success: boolean;
  /** 服务商返回的业务流水号 */
  bizId?: string;
  message?: string;
  /** 实际下发文本（console provider 用于落库展示） */
  content?: string;
}

/** 短信服务商策略：console（本地）/ aliyun / tencent。 */
export interface SmsProvider {
  readonly name: string;
  send(input: SmsSendInput, cfg: SmsConfigValues): Promise<SmsSendResult>;
}
