import { Logger } from "@nestjs/common";
import type { SmsProvider, SmsSendInput, SmsSendResult } from "../sms.types";
import type { SmsConfigValues } from "../../config/config.types";

/**
 * 本地控制台短信通道（默认）。不对接真实运营商，仅把内容打到日志，
 * 配合 SysSmsLog 落库即可在开发环境完整跑通验证码登录链路。
 */
export class ConsoleSmsProvider implements SmsProvider {
  readonly name = "console";
  private readonly logger = new Logger("ConsoleSmsProvider");

  async send(input: SmsSendInput, cfg: SmsConfigValues): Promise<SmsSendResult> {
    const content = buildContent(input, cfg);
    this.logger.log(`[SMS/console] -> ${input.phone}: ${content}`);
    return {
      success: true,
      content,
      message: "本地控制台发送（未对接真实短信通道）",
    };
  }
}

function buildContent(input: SmsSendInput, cfg: SmsConfigValues): string {
  const sign = cfg.signName ? `【${cfg.signName}】` : "";
  if (input.params.code) {
    const expire = input.params.expire ?? "5";
    return `${sign}您的验证码是 ${input.params.code}，${expire} 分钟内有效，请勿泄露。`;
  }
  const kv = Object.entries(input.params)
    .map(([k, v]) => `${k}=${v}`)
    .join(", ");
  return `${sign}${input.templateKey}${kv ? ` (${kv})` : ""}`;
}
