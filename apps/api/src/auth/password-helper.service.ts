import { Injectable, BadRequestException } from "@nestjs/common";
import * as bcrypt from "bcryptjs";
import { CryptoService } from "./crypto.service";
import { PasswordPolicyService } from "../sys/config/password-policy.service";

@Injectable()
export class PasswordHelperService {
  constructor(
    private readonly cryptoService: CryptoService,
    private readonly passwordPolicy: PasswordPolicyService,
  ) {}

  async processAndHash(rawPassword: string): Promise<string> {
    const decrypted = await this.decrypt(rawPassword);
    await this.passwordPolicy.validate(decrypted);
    return bcrypt.hash(decrypted, 10);
  }

  async hashPlaintext(plainPassword: string): Promise<string> {
    await this.passwordPolicy.validate(plainPassword);
    return bcrypt.hash(plainPassword, 10);
  }

  async decrypt(rawPassword: string): Promise<string> {
    if (!rawPassword) return rawPassword;
    if (await this.cryptoService.isEnabled()) {
      try {
        return await this.cryptoService.decrypt(rawPassword);
      } catch {
        throw new BadRequestException("密码密文解析失败");
      }
    }
    return rawPassword;
  }
}
