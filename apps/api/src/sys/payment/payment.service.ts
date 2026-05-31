import { Injectable } from "@nestjs/common";
import { SystemConfigService } from "../config/system-config.service";
import type { PaymentConfigValues } from "../config/config.types";
import type {
  PaymentProvider,
  PaymentOrderInput,
  PaymentOrderResult,
} from "./payment.types";
import { ConsolePaymentProvider } from "./providers/console.provider";
import { AlipayPaymentProvider } from "./providers/alipay.provider";
import { WechatPayProvider } from "./providers/wechatpay.provider";

/**
 * 支付服务（对齐原版支付渠道）。按 payment 配置组的 provider + 凭证存在性选择
 * 渠道；缺凭证回退 console（返回真实结构的本地订单供测试）。仅 node:crypto+fetch。
 */
@Injectable()
export class PaymentService {
  private readonly consoleProvider = new ConsolePaymentProvider();
  private readonly alipayProvider = new AlipayPaymentProvider();
  private readonly wechatpayProvider = new WechatPayProvider();

  constructor(private readonly systemConfig: SystemConfigService) {}

  /** 创建测试订单（金额默认 0.01 元）。 */
  async createTestOrder(input?: {
    amount?: number;
    subject?: string;
  }): Promise<PaymentOrderResult> {
    const cfg = await this.systemConfig.getPayment();
    const provider = this.pickProvider(cfg);
    const order: PaymentOrderInput = {
      outTradeNo: `test_${Date.now()}`,
      amount: input?.amount && input.amount > 0 ? input.amount : 0.01,
      subject: input?.subject || "配置中心测试订单",
    };
    try {
      return await provider.createOrder(order, cfg);
    } catch (e) {
      return {
        success: false,
        provider: provider.name,
        orderNo: order.outTradeNo,
        amount: order.amount,
        subject: order.subject,
        message: (e as Error).message,
      };
    }
  }

  private pickProvider(cfg: PaymentConfigValues): PaymentProvider {
    if (
      cfg.provider === "alipay" &&
      cfg.alipay?.enabled &&
      cfg.alipay.appId &&
      cfg.alipay.privateKey
    ) {
      return this.alipayProvider;
    }
    if (
      cfg.provider === "wechatpay" &&
      cfg.wechatPay?.enabled &&
      cfg.wechatPay.mchId &&
      cfg.wechatPay.privateKey &&
      cfg.wechatPay.certSerialNo
    ) {
      return this.wechatpayProvider;
    }
    return this.consoleProvider;
  }
}
