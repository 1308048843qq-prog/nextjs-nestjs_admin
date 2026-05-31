import { Module } from "@nestjs/common";
import { PaymentService } from "./payment.service";
import { PaymentController } from "./payment.controller";

/** 支付模块：支付宝/微信/本地渠道。SystemConfigService 由全局 ConfigModule 提供。 */
@Module({
  controllers: [PaymentController],
  providers: [PaymentService],
  exports: [PaymentService],
})
export class PaymentModule {}
