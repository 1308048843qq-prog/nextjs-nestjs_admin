import { Logger } from "@nestjs/common";
import { createHmac, randomUUID } from "node:crypto";
import type { SmsProvider, SmsSendInput, SmsSendResult } from "../sms.types";
import type { SmsConfigValues } from "../../config/config.types";

/**
 * 阿里云短信（Dysmsapi 2017-05-25，RPC 风格 HMAC-SHA1 签名）。
 * 仅用 node:crypto + 全局 fetch，无重型 SDK。填好 AccessKey + 模板 + 签名即生效。
 */
export class AliyunSmsProvider implements SmsProvider {
  readonly name = "aliyun";
  private readonly logger = new Logger("AliyunSmsProvider");
  private readonly endpoint = "https://dysmsapi.aliyuncs.com/";

  async send(input: SmsSendInput, cfg: SmsConfigValues): Promise<SmsSendResult> {
    const { accessKeyId, accessKeySecret } = cfg.aliyun;
    const templateCode =
      (cfg.templates as Record<string, string>)?.[input.templateKey] || "";
    if (!templateCode) {
      return { success: false, message: `未配置阿里云短信模板：${input.templateKey}` };
    }

    const params: Record<string, string> = {
      Action: "SendSms",
      Version: "2017-05-25",
      RegionId: "cn-hangzhou",
      Format: "JSON",
      SignatureMethod: "HMAC-SHA1",
      SignatureVersion: "1.0",
      SignatureNonce: randomUUID(),
      Timestamp: new Date().toISOString().replace(/\.\d{3}Z$/, "Z"),
      AccessKeyId: accessKeyId,
      PhoneNumbers: input.phone,
      SignName: cfg.signName,
      TemplateCode: templateCode,
      TemplateParam: JSON.stringify(input.params),
    };

    const signature = this.sign(params, accessKeySecret);
    const query = this.canonicalize({ ...params, Signature: signature });

    const resp = await fetch(`${this.endpoint}?${query}`, { method: "GET" });
    const data = (await resp.json()) as {
      Code?: string;
      Message?: string;
      BizId?: string;
    };
    const success = data.Code === "OK";
    if (!success) {
      this.logger.warn(`阿里云短信失败：${data.Code} ${data.Message}`);
    }
    return {
      success,
      bizId: data.BizId,
      message: data.Message || data.Code,
    };
  }

  private sign(params: Record<string, string>, secret: string): string {
    const canonical = this.canonicalize(params);
    const stringToSign = `GET&${this.percentEncode("/")}&${this.percentEncode(canonical)}`;
    return createHmac("sha1", `${secret}&`).update(stringToSign).digest("base64");
  }

  private canonicalize(params: Record<string, string>): string {
    return Object.keys(params)
      .sort()
      .map((k) => `${this.percentEncode(k)}=${this.percentEncode(params[k])}`)
      .join("&");
  }

  /** RFC3986 编码（阿里云要求）。 */
  private percentEncode(s: string): string {
    return encodeURIComponent(s)
      .replace(/\+/g, "%20")
      .replace(/\*/g, "%2A")
      .replace(/%7E/g, "~");
  }
}
