import { Injectable, BadRequestException } from "@nestjs/common";
import { SystemConfigService } from "./system-config.service";

/**
 * 密码强度校验（读取 password 配置组）。供注册、改密、用户创建/更新等
 * 显式设置密码的入口调用。规则不满足时抛出含原因的 BadRequestException。
 */
@Injectable()
export class PasswordPolicyService {
  constructor(private readonly systemConfig: SystemConfigService) {}

  async validate(plain: string): Promise<void> {
    const p = await this.systemConfig.getPassword();
    const value = plain ?? "";
    const errors: string[] = [];

    if (p.minLength && value.length < p.minLength) {
      errors.push(`至少 ${p.minLength} 位`);
    }
    if (p.maxLength && value.length > p.maxLength) {
      errors.push(`至多 ${p.maxLength} 位`);
    }
    if (p.requireUppercase && !/[A-Z]/.test(value)) {
      errors.push("需包含大写字母");
    }
    if (p.requireLowercase && !/[a-z]/.test(value)) {
      errors.push("需包含小写字母");
    }
    if (p.requireNumber && !/[0-9]/.test(value)) {
      errors.push("需包含数字");
    }
    if (p.requireSpecial && !/[^A-Za-z0-9]/.test(value)) {
      errors.push("需包含特殊字符");
    }

    if (errors.length > 0) {
      throw new BadRequestException(`密码不符合安全策略：${errors.join("、")}`);
    }
  }
}
