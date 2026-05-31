import { Body, Controller, Post, UseGuards } from "@nestjs/common";
import { PaymentService } from "./payment.service";
import { TestOrderDto } from "./dto/test-order.dto";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { PermissionsGuard } from "../../common/guards/permissions.guard";
import { RequirePermissions } from "../../common/decorators/permissions.decorator";
import { ApiTags, ApiOperation, ApiBearerAuth } from "@nestjs/swagger";

@ApiTags("sys/payment")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@Controller("sys/payment")
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Post("test-order")
  @RequirePermissions("sys:payment:test")
  @ApiOperation({ summary: "创建测试订单（校验支付渠道）" })
  async testOrder(@Body() dto: TestOrderDto) {
    return this.paymentService.createTestOrder(dto);
  }
}
