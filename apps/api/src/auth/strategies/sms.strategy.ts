import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PrismaService } from "../../prisma/prisma.service";
import { RedisService } from "../../redis/redis.service";
import { LoginStrategy } from "./login-strategy.interface";

@Injectable()
export class SmsStrategy implements LoginStrategy {
  readonly name = "sms";

  constructor(
    private prisma: PrismaService,
    private redis: RedisService,
  ) {}

  async authenticate(
    params: Record<string, any>,
    tenantId?: number | null,
  ): Promise<{ userId: number }> {
    const { phone, smsCode } = params;

    if (!phone || !smsCode) {
      throw new UnauthorizedException("手机号和验证码不能为空");
    }

    // 校验验证码
    const cacheKey = `sms:login:${phone}`;
    const cached = await this.redis.get(cacheKey);
    if (!cached || cached !== smsCode) {
      throw new UnauthorizedException("验证码错误或已过期");
    }

    // 验证通过后删除已使用的验证码
    await this.redis.del(cacheKey);

    // 查找用户
    const user = await this.prisma.sysUser.findFirst({
      where: {
        phone,
        tenantId: tenantId ?? undefined,
        deleted: 0,
      },
    });

    if (!user) {
      throw new UnauthorizedException("该手机号未注册");
    }

    if (user.status !== 1) {
      throw new UnauthorizedException("用户账号已禁用或待审核");
    }

    return { userId: user.id };
  }
}
