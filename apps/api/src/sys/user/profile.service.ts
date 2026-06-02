import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from "@nestjs/common";
import * as bcrypt from "bcryptjs";
import { PrismaService } from "../../prisma/prisma.service";
import { PasswordHelperService } from "../../auth/password-helper.service";
import { UpdateProfileDto } from "./dto/update-profile.dto";
import { ChangePasswordDto } from "./dto/change-password.dto";

@Injectable()
export class ProfileService {
  constructor(
    private prisma: PrismaService,
    private passwordHelper: PasswordHelperService,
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

    const decryptedOldPassword = await this.passwordHelper.decrypt(dto.oldPassword);
    const valid = await bcrypt.compare(decryptedOldPassword, user.password);
    if (!valid) throw new BadRequestException("原密码错误");

    const hashedPassword = await this.passwordHelper.processAndHash(dto.newPassword);
    await this.prisma.sysUser.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });
    return { success: true };
  }
}
