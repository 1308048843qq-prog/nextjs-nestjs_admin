import { Logger } from "@nestjs/common";
import { createHash, createHmac } from "node:crypto";
import type { SmsProvider, SmsSendInput, SmsSendResult } from "../sms.types";
import type { SmsConfigValues } from "../../config/config.types";

/**
 * 腾讯云短信（2021-01-11，TC3-HMAC-SHA256 签名）。
 * 仅用 node:crypto + 全局 fetch。模板用 {1},{2}… 占位，约定 verifyCode
 * 模板首参为验证码、次参为有效期。填好 SecretId/SecretKey/SdkAppId + 模板即生效。
 */
export class TencentSmsProvider implements SmsProvider {
  readonly name = "tencent";
  private readonly logger = new Logger("TencentSmsProvider");
  private readonly host = "sms.tencentcloudapi.com";
  private readonly service = "sms";
  private readonly version = "2021-01-11";
  private readonly action = "SendSms";
  private readonly region = "ap-guangzhou";

  async send(input: SmsSendInput, cfg: SmsConfigValues): Promise<SmsSendResult> {
    const { secretId, secretKey, sdkAppId } = cfg.tencent;
    const templateId =
      (cfg.templates as Record<string, string>)?.[input.templateKey] || "";
    if (!templateId) {
      return { success: false, message: `未配置腾讯云短信模板：${input.templateKey}` };
    }

    const payload = JSON.stringify({
      PhoneNumberSet: [this.normalizePhone(input.phone)],
      SmsSdkAppId: sdkAppId,
      SignName: cfg.signName,
      TemplateId: templateId,
      TemplateParamSet: this.buildParamSet(input),
    });

    const timestamp = Math.floor(Date.now() / 1000);
    const date = new Date(timestamp * 1000).toISOString().slice(0, 10);

    // 1) 拼接规范请求串
    const canonicalRequest = [
      "POST",
      "/",
      "",
      `content-type:application/json; charset=utf-8\nhost:${this.host}\n`,
      "content-type;host",
      this.sha256hex(payload),
    ].join("\n");

    // 2) 拼接待签名字符串
    const credentialScope = `${date}/${this.service}/tc3_request`;
    const stringToSign = [
      "TC3-HMAC-SHA256",
      String(timestamp),
      credentialScope,
      this.sha256hex(canonicalRequest),
    ].join("\n");

    // 3) 计算签名（逐级派生密钥）
    const secretDate = this.hmac(`TC3${secretKey}`, date);
    const secretService = this.hmac(secretDate, this.service);
    const secretSigning = this.hmac(secretService, "tc3_request");
    const signature = createHmac("sha256", secretSigning)
      .update(stringToSign)
      .digest("hex");

    const authorization =
      `TC3-HMAC-SHA256 Credential=${secretId}/${credentialScope}, ` +
      `SignedHeaders=content-type;host, Signature=${signature}`;

    const resp = await fetch(`https://${this.host}`, {
      method: "POST",
      headers: {
        Authorization: authorization,
        "Content-Type": "application/json; charset=utf-8",
        Host: this.host,
        "X-TC-Action": this.action,
        "X-TC-Version": this.version,
        "X-TC-Timestamp": String(timestamp),
        "X-TC-Region": this.region,
      },
      body: payload,
    });
    const data = (await resp.json()) as {
      Response?: {
        Error?: { Code: string; Message: string };
        SendStatusSet?: Array<{ Code: string; Message: string; SerialNo?: string }>;
      };
    };
    const r = data.Response;
    if (r?.Error) {
      this.logger.warn(`腾讯云短信失败：${r.Error.Code} ${r.Error.Message}`);
      return { success: false, message: `${r.Error.Code}: ${r.Error.Message}` };
    }
    const st = r?.SendStatusSet?.[0];
    return {
      success: st?.Code === "Ok",
      bizId: st?.SerialNo,
      message: st?.Message || st?.Code,
    };
  }

  private buildParamSet(input: SmsSendInput): string[] {
    if (input.params.code) {
      const arr = [input.params.code];
      if (input.params.expire) arr.push(input.params.expire);
      return arr;
    }
    return Object.values(input.params);
  }

  /** 腾讯要求 E.164：大陆 11 位号自动补 +86。 */
  private normalizePhone(phone: string): string {
    if (/^\d{11}$/.test(phone)) return `+86${phone}`;
    return phone.startsWith("+") ? phone : `+${phone}`;
  }

  private hmac(key: string | Buffer, data: string): Buffer {
    return createHmac("sha256", key).update(data).digest();
  }

  private sha256hex(s: string): string {
    return createHash("sha256").update(s).digest("hex");
  }
}
