import { Logger } from "@nestjs/common";
import { createSign, randomUUID } from "node:crypto";
import type {
  PaymentProvider,
  PaymentOrderInput,
  PaymentOrderResult,
} from "../payment.types";
import type { PaymentConfigValues } from "../../config/config.types";

/**
 * 微信支付 Native 下单（APIv3，RSA-SHA256 签名，返回 code_url 二维码）。
 * 仅用 node:crypto + 全局 fetch。填好 mchId + 商户私钥 + 证书序列号即生效。
 */
export class WechatPayProvider implements PaymentProvider {
  readonly name = "wechatpay";
  private readonly logger = new Logger("WechatPayProvider");
  private readonly host = "https://api.mch.weixin.qq.com";
  private readonly path = "/v3/pay/transactions/native";

  async createOrder(
    input: PaymentOrderInput,
    cfg: PaymentConfigValues,
  ): Promise<PaymentOrderResult> {
    const { appId, mchId, privateKey, certSerialNo, notifyUrl } = cfg.wechatPay;
    const body = JSON.stringify({
      appid: appId,
      mchid: mchId,
      description: input.subject,
      out_trade_no: input.outTradeNo,
      notify_url: notifyUrl || "https://example.com/notify",
      amount: { total: Math.round(input.amount * 100), currency: "CNY" },
    });

    const timestamp = Math.floor(Date.now() / 1000).toString();
    const nonce = randomUUID().replace(/-/g, "");
    const message = `POST\n${this.path}\n${timestamp}\n${nonce}\n${body}\n`;
    const signer = createSign("RSA-SHA256");
    signer.update(message, "utf8");
    const signature = signer.sign(this.toPem(privateKey), "base64");
    const auth =
      `WECHATPAY2-SHA256-RSA2048 mchid="${mchId}",nonce_str="${nonce}",` +
      `signature="${signature}",timestamp="${timestamp}",serial_no="${certSerialNo}"`;

    const resp = await fetch(`${this.host}${this.path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: auth,
        "User-Agent": "mars-admin",
      },
      body,
    });
    const data = (await resp.json()) as {
      code_url?: string;
      code?: string;
      message?: string;
    };
    if (resp.status === 200 && data.code_url) {
      return {
        success: true,
        provider: "wechatpay",
        orderNo: input.outTradeNo,
        amount: input.amount,
        subject: input.subject,
        codeUrl: data.code_url,
        message: "下单成功",
      };
    }
    const msg = `${data.code || resp.status}: ${data.message || "微信下单失败"}`;
    this.logger.warn(`微信支付下单失败：${msg}`);
    return {
      success: false,
      provider: "wechatpay",
      orderNo: input.outTradeNo,
      amount: input.amount,
      subject: input.subject,
      message: msg,
    };
  }

  private toPem(key: string): string {
    if (key.includes("BEGIN")) return key;
    const lines = key.replace(/\s+/g, "").match(/.{1,64}/g)?.join("\n") ?? key;
    return `-----BEGIN PRIVATE KEY-----\n${lines}\n-----END PRIVATE KEY-----`;
  }
}
