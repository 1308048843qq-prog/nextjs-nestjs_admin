import { Logger } from "@nestjs/common";
import type {
  PaymentProvider,
  PaymentOrderInput,
  PaymentOrderResult,
} from "../payment.types";

/**
 * 本地支付通道（默认）：返回一笔结构完整的本地订单，供测试按钮联调，
 * 不对接真实支付网关。
 */
export class ConsolePaymentProvider implements PaymentProvider {
  readonly name = "console";
  private readonly logger = new Logger("ConsolePaymentProvider");

  async createOrder(input: PaymentOrderInput): Promise<PaymentOrderResult> {
    this.logger.log(
      `[Payment/console] 本地下单 ${input.outTradeNo} ¥${input.amount} ${input.subject}`,
    );
    return {
      success: true,
      provider: "console",
      orderNo: input.outTradeNo,
      amount: input.amount,
      subject: input.subject,
      codeUrl: `mars-pay://local/${input.outTradeNo}`,
      payUrl: `https://example.com/pay/${input.outTradeNo}`,
      message: "本地通道下单成功（未对接真实网关）",
    };
  }
}
