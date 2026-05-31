import { Logger } from "@nestjs/common";
import { createSign } from "node:crypto";
import type {
  PaymentProvider,
  PaymentOrderInput,
  PaymentOrderResult,
} from "../payment.types";
import type { PaymentConfigValues } from "../../config/config.types";

/**
 * 支付宝当面付 alipay.trade.precreate（RSA2 签名，返回二维码内容）。
 * 仅用 node:crypto + 全局 fetch。填好 appId + 应用私钥即生效。
 */
export class AlipayPaymentProvider implements PaymentProvider {
  readonly name = "alipay";
  private readonly logger = new Logger("AlipayPaymentProvider");
  private readonly gateway = "https://openapi.alipay.com/gateway.do";

  async createOrder(
    input: PaymentOrderInput,
    cfg: PaymentConfigValues,
  ): Promise<PaymentOrderResult> {
    const { appId, privateKey, notifyUrl } = cfg.alipay;
    const params: Record<string, string> = {
      app_id: appId,
      method: "alipay.trade.precreate",
      format: "JSON",
      charset: "utf-8",
      sign_type: "RSA2",
      timestamp: this.formatTs(new Date()),
      version: "1.0",
      biz_content: JSON.stringify({
        out_trade_no: input.outTradeNo,
        total_amount: input.amount.toFixed(2),
        subject: input.subject,
      }),
    };
    if (notifyUrl) params.notify_url = notifyUrl;
    params.sign = this.sign(params, privateKey);

    const resp = await fetch(this.gateway, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded;charset=utf-8",
      },
      body: new URLSearchParams(params).toString(),
    });
    const data = (await resp.json()) as Record<string, { code?: string; msg?: string; sub_code?: string; sub_msg?: string; qr_code?: string }>;
    const r = data.alipay_trade_precreate_response;
    if (r?.code === "10000") {
      return {
        success: true,
        provider: "alipay",
        orderNo: input.outTradeNo,
        amount: input.amount,
        subject: input.subject,
        codeUrl: r.qr_code,
        message: "下单成功",
      };
    }
    const msg = r ? `${r.sub_code || r.code}: ${r.sub_msg || r.msg}` : "支付宝下单失败";
    this.logger.warn(`支付宝下单失败：${msg}`);
    return {
      success: false,
      provider: "alipay",
      orderNo: input.outTradeNo,
      amount: input.amount,
      subject: input.subject,
      message: msg,
    };
  }

  /** 排除 sign/空值，按 key 升序拼接后 RSA-SHA256 签名。 */
  private sign(params: Record<string, string>, privateKey: string): string {
    const content = Object.keys(params)
      .filter((k) => k !== "sign" && params[k] !== "" && params[k] != null)
      .sort()
      .map((k) => `${k}=${params[k]}`)
      .join("&");
    const signer = createSign("RSA-SHA256");
    signer.update(content, "utf8");
    return signer.sign(this.toPem(privateKey), "base64");
  }

  private toPem(key: string): string {
    if (key.includes("BEGIN")) return key;
    const lines = key.replace(/\s+/g, "").match(/.{1,64}/g)?.join("\n") ?? key;
    return `-----BEGIN PRIVATE KEY-----\n${lines}\n-----END PRIVATE KEY-----`;
  }

  private formatTs(d: Date): string {
    const p = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }
}
