import type { PaymentConfigValues } from "../config/config.types";

export interface PaymentOrderInput {
  outTradeNo: string;
  /** 金额（元） */
  amount: number;
  subject: string;
}

export interface PaymentOrderResult {
  success: boolean;
  provider: string;
  orderNo: string;
  amount: number;
  subject: string;
  /** 支付跳转链接（或本地占位） */
  payUrl?: string;
  /** 二维码内容（支付宝 precreate / 微信 native code_url） */
  codeUrl?: string;
  message?: string;
}

export interface PaymentProvider {
  readonly name: string;
  createOrder(
    input: PaymentOrderInput,
    cfg: PaymentConfigValues,
  ): Promise<PaymentOrderResult>;
}
