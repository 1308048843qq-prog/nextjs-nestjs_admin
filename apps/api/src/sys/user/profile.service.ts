import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from "@nestjs/common";
import * as bcrypt from "bcryptjs";
import { PrismaService } from "../../prisma/prisma.service";
import { PasswordPolicyService } from "../config/password-policy.service";
import { CryptoService } from "../../auth/crypto.service";
import { UpdateProfileDto } from "./dto/update-profile.dto";
import { ChangePasswordDto } from "./dto/change-password.dto";

@Injectable()
export class ProfileService {
  constructor(
    private prisma: PrismaService,
    private passwordPolicy: PasswordPolicyService,
    private cryptoService: CryptoService,
  ) {}

  /** 更新当前登录用户的基础资料。 */
  async updateProfile(userId: number, dto: UpdateProfileDto) {
    return this.prisma.sysUser.update({
      where: { id: userId },
      data: { ...dto },
      select: {
        id: true,
        username: true,
        nickname: true,
        email: true,
        phone: true,
        avatar: true,
        gender: true,
        status: true,
        deptId: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  /** 修改当前登录用户的密码，需校验原密码。 */
  async changePassword(userId: number, dto: ChangePasswordDto) {
    const user = await this.prisma.sysUser.findUnique({
      where: { id: userId },
      select: { password: true },
    });
    if (!user) throw new NotFoundException("用户不存在");

    let decryptedOldPassword = dto.oldPassword;
    let decryptedNewPassword = dto.newPassword;

    if (await this.cryptoService.isEnabled()) {
      try {
        decryptedOldPassword = await this.cryptoService.decrypt(dto.oldPassword);
        decryptedNewPassword = await this.cryptoService.decrypt(dto.newPassword);
      } catch (e) {
        throw new BadRequestException("密码密文解析失败");
      }
    }

    const valid = await bcrypt.compare(decryptedOldPassword, user.password);
    if (!valid) throw new BadRequestException("原密码错误");

    await this.passwordPolicy.validate(decryptedNewPassword);
    const hashedPassword = await bcrypt.hash(decryptedNewPassword, 10);
    await this.prisma.sysUser.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });
    return { success: true };
  }
}
