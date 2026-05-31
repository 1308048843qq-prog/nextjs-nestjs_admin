import { Injectable, UnauthorizedException } from "@nestjs/common";
import * as bcrypt from "bcryptjs";
import { PrismaService } from "../../prisma/prisma.service";
import { CryptoService } from "../crypto.service";
import { LoginAttemptService } from "../login-attempt.service";
import { LoginStrategy } from "./login-strategy.interface";

@Injectable()
export class PasswordStrategy implements LoginStrategy {
  readonly name = "password";

  constructor(
    private prisma: PrismaService,
    private cryptoService: CryptoService,
    private loginAttempt: LoginAttemptService,
  ) {}

  async authenticate(
    params: Record<string, any>,
    tenantId?: number | null,
  ): Promise<{ userId: number }> {
    const { username, password } = params;

    if (!username || !password) {
      throw new UnauthorizedException("用户名和密码不能为空");
    }

    const t = tenantId ?? 0;
    // 锁定闸门：连续失败超过阈值时直接拒绝。
    await this.loginAttempt.assertNotLocked(t, username);

    let decryptedPassword = password;
    if (await this.cryptoService.isEnabled()) {
      try {
        decryptedPassword = await this.cryptoService.decrypt(password);
      } catch (e) {
        throw new UnauthorizedException("登录密码密文解析失败");
      }
    }

    const user = await this.prisma.sysUser.findFirst({
      where: {
        username,
        tenantId: tenantId ?? undefined,
        deleted: 0,
      },
    });

    if (!user) {
      await this.loginAttempt.recordFailure(t, username);
      throw new UnauthorizedException("用户名或密码错误");
    }

    if (user.status !== 1) {
      throw new UnauthorizedException("用户账号已禁用或待审核");
    }

    const valid = await bcrypt.compare(decryptedPassword, user.password);
    if (!valid) {
      await this.loginAttempt.recordFailure(t, username);
      throw new UnauthorizedException("用户名或密码错误");
    }

    // 登录成功，清零失败计数。
    await this.loginAttempt.clear(t, username);
    return { userId: user.id };
  }
}
