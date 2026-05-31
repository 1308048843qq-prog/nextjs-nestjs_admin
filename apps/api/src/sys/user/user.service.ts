import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from "@nestjs/common";
import * as bcrypt from "bcryptjs";
import { PrismaService } from "../../prisma/prisma.service";
import { PasswordPolicyService } from "../config/password-policy.service";
import { CryptoService } from "../../auth/crypto.service";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";

@Injectable()
export class UserService {
  constructor(
    private prisma: PrismaService,
    private passwordPolicy: PasswordPolicyService,
    private cryptoService: CryptoService,
  ) {}

  async findAll(
    page = 1,
    pageSize = 10,
    filters?: {
      username?: string;
      nickname?: string;
      phone?: string;
      status?: number;
      deptId?: number;
      beginTime?: string;
      endTime?: string;
    },
  ) {
    const skip = (page - 1) * pageSize;

    // 动态构建 where 条件
    const where: any = {};
    if (filters?.username) {
      where.username = { contains: filters.username };
    }
    if (filters?.nickname) {
      where.nickname = { contains: filters.nickname };
    }
    if (filters?.phone) {
      where.phone = { contains: filters.phone };
    }
    if (filters?.status !== undefined) {
      where.status = filters.status;
    }
    if (filters?.deptId !== undefined) {
      where.deptId = filters.deptId;
    }
    if (filters?.beginTime || filters?.endTime) {
      where.createdAt = {};
      if (filters.beginTime) {
        where.createdAt.gte = new Date(filters.beginTime);
      }
      if (filters.endTime) {
        where.createdAt.lte = new Date(filters.endTime);
      }
    }

    const [items, total] = await Promise.all([
      this.prisma.sysUser.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          username: true,
          nickname: true,
          email: true,
          avatar: true,
          gender: true,
          status: true,
          deptId: true,
          createdAt: true,
          updatedAt: true,
          userRoles: {
            include: { role: { select: { id: true, name: true, code: true } } },
          },
          dept: { select: { deptName: true } },
          userPosts: { select: { postId: true } },
        },
      }),
      this.prisma.sysUser.count({ where }),
    ]);

    return {
      items: items.map((u) => ({
        ...u,
        roles: u.userRoles.map((ur) => ur.role),
        roleIds: u.userRoles.map((ur) => ur.role.id),
        deptName: u.dept?.deptName ?? null,
        postIds: u.userPosts.map((up) => up.postId),
      })),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async findOne(id: number) {
    const user = await this.prisma.sysUser.findUnique({
      where: { id },
      select: {
        id: true,
        username: true,
        nickname: true,
        email: true,
        avatar: true,
        gender: true,
        status: true,
        deptId: true,
        createdAt: true,
        updatedAt: true,
        userRoles: {
          include: { role: { select: { id: true, name: true, code: true } } },
        },
        dept: { select: { deptName: true } },
        userPosts: { select: { postId: true } },
      },
    });
    if (!user) throw new NotFoundException("User not found");
    return {
      ...user,
      roles: user.userRoles.map((ur) => ur.role),
      roleIds: user.userRoles.map((ur) => ur.role.id),
      deptName: user.dept?.deptName ?? null,
      postIds: user.userPosts.map((up) => up.postId),
    };
  }

  async create(dto: CreateUserDto) {
    const existing = await this.prisma.sysUser.findUnique({
      where: { username: dto.username },
    });
    if (existing) throw new BadRequestException("Username already exists");

    const { roleIds, postIds, ...userData } = dto;
    let decryptedPassword = userData.password;
    if (await this.cryptoService.isEnabled()) {
      try {
        decryptedPassword = await this.cryptoService.decrypt(userData.password);
      } catch (e) {
        throw new BadRequestException("密码密文解析失败");
      }
    }
    await this.passwordPolicy.validate(decryptedPassword);
    const hashedPassword = await bcrypt.hash(decryptedPassword, 10);

    const user = await this.prisma.sysUser.create({
      data: { ...userData, password: hashedPassword },
      select: {
        id: true,
        username: true,
        nickname: true,
        email: true,
        avatar: true,
        gender: true,
        status: true,
        createdAt: true,
      },
    });

    if (roleIds && roleIds.length > 0) {
      await this.prisma.sysUserRole.createMany({
        data: roleIds.map((roleId) => ({ userId: user.id, roleId })),
      });
    }

    if (postIds && postIds.length > 0) {
      await this.prisma.sysUserPost.createMany({
        data: postIds.map((postId) => ({ userId: user.id, postId })),
      });
    }

    return user;
  }

  async update(id: number, dto: UpdateUserDto) {
    const user = await this.findOne(id);

    // 超级管理员保护：禁止修改用户名和状态
    if (user.username === "admin") {
      if (dto.status !== undefined && dto.status !== user.status) {
        throw new BadRequestException("不能修改超级管理员的状态");
      }
    }

    const { roleIds, postIds, password, ...userData } = dto;
    const data: any = { ...userData };
    if (password) {
      let decryptedPassword = password;
      if (await this.cryptoService.isEnabled()) {
        try {
          decryptedPassword = await this.cryptoService.decrypt(password);
        } catch (e) {
          throw new BadRequestException("密码密文解析失败");
        }
      }
      await this.passwordPolicy.validate(decryptedPassword);
      data.password = await bcrypt.hash(decryptedPassword, 10);
    }

    const updated = await this.prisma.sysUser.update({
      where: { id },
      data,
      select: {
        id: true,
        username: true,
        nickname: true,
        email: true,
        avatar: true,
        gender: true,
        status: true,
        updatedAt: true,
      },
    });

    if (roleIds !== undefined) {
      await this.prisma.sysUserRole.deleteMany({ where: { userId: id } });
      if (roleIds.length > 0) {
        await this.prisma.sysUserRole.createMany({
          data: roleIds.map((roleId) => ({ userId: id, roleId })),
        });
      }
    }

    if (postIds !== undefined) {
      await this.prisma.sysUserPost.deleteMany({ where: { userId: id } });
      if (postIds.length > 0) {
        await this.prisma.sysUserPost.createMany({
          data: postIds.map((postId) => ({ userId: id, postId })),
        });
      }
    }

    return updated;
  }

  async remove(id: number) {
    const user = await this.findOne(id);

    // 禁止删除超级管理员
    if (user.username === "admin") {
      throw new BadRequestException("不能删除超级管理员账号");
    }

    // Remove user-role associations
    await this.prisma.sysUserRole.deleteMany({ where: { userId: id } });

    return this.prisma.sysUser.delete({
      where: { id },
      select: { id: true },
    });
  }

  async assignRoles(userId: number, roleIds: number[]) {
    await this.findOne(userId);

    // Replace all user-role associations
    await this.prisma.sysUserRole.deleteMany({ where: { userId } });

    if (roleIds.length > 0) {
      await this.prisma.sysUserRole.createMany({
        data: roleIds.map((roleId) => ({ userId, roleId })),
      });
    }

    return { success: true };
  }

  // 切换用户状态
  async changeStatus(id: number, status: number, operatorId?: number) {
    const user = await this.findOne(id);

    // 禁止禁用超级管理员
    if (status === 0 && user.username === "admin") {
      throw new BadRequestException("不能禁用超级管理员账号");
    }

    // 禁止自己禁用自己
    if (status === 0 && operatorId === id) {
      throw new BadRequestException("不能禁用自己的账号");
    }

    return this.prisma.sysUser.update({
      where: { id },
      data: { status },
      select: { id: true, status: true },
    });
  }

  // 重置用户密码，默认 123456
  async resetPassword(id: number, password = "123456") {
    await this.findOne(id);
    let decryptedPassword = password;
    if (await this.cryptoService.isEnabled()) {
      try {
        decryptedPassword = await this.cryptoService.decrypt(password);
      } catch (e) {
        throw new BadRequestException("密码密文解析失败");
      }
    }
    const hashedPassword = await bcrypt.hash(decryptedPassword, 10);
    return this.prisma.sysUser.update({
      where: { id },
      data: { password: hashedPassword },
      select: { id: true },
    });
  }

  // 批量删除用户
  async batchRemove(ids: number[]) {
    // 先删除用户-角色关联
    await this.prisma.sysUserRole.deleteMany({
      where: { userId: { in: ids } },
    });
    const result = await this.prisma.sysUser.deleteMany({
      where: { id: { in: ids } },
    });
    return { count: result.count };
  }

  // 切换离职状态
  async toggleQuit(id: number) {
    const user = await this.prisma.sysUser.findUnique({ where: { id } });
    if (!user) throw new NotFoundException("用户不存在");
    const nextQuit = user.isQuit === 1 ? 0 : 1;
    return this.prisma.sysUser.update({
      where: { id },
      data: { isQuit: nextQuit },
    });
  }

  // 审核通过
  async approve(id: number) {
    const user = await this.prisma.sysUser.findUnique({ where: { id } });
    if (!user) throw new NotFoundException("用户不存在");
    if (user.status !== 2) throw new BadRequestException("该用户不在待审核状态");
    return this.prisma.sysUser.update({
      where: { id },
      data: { status: 1 },
    });
  }

  // 审核拒绝
  async reject(id: number) {
    const user = await this.prisma.sysUser.findUnique({ where: { id } });
    if (!user) throw new NotFoundException("用户不存在");
    if (user.status !== 2) throw new BadRequestException("该用户不在待审核状态");
    return this.prisma.sysUser.update({
      where: { id },
      data: { status: 3 },
    });
  }

  // 导出用户到 CSV
  async exportUsers(filters?: { username?: string; status?: number; userType?: string; deptId?: number; ids?: number[] }) {
    const where: any = {};
    if (filters?.username) {
      where.username = { contains: filters.username };
    }
    if (filters?.status !== undefined) {
      where.status = filters.status;
    }
    if (filters?.userType) {
      where.userType = filters.userType;
    }
    if (filters?.deptId !== undefined) {
      where.deptId = filters.deptId;
    }
    if (filters?.ids && filters.ids.length > 0) {
      where.id = { in: filters.ids };
    }

    const users = await this.prisma.sysUser.findMany({
      where,
      include: { dept: { select: { deptName: true } } },
      orderBy: { id: "asc" },
    });

    const headers = ["用户ID", "账号", "昵称", "邮箱", "手机号", "性别(0未知1男2女)", "用户类型", "状态(0禁用1正常2待审核3已拒绝)", "是否离职(0在职1离职)", "部门", "备注"];
    const rows = users.map((u) => [
      u.id,
      u.username,
      u.nickname || "",
      u.email || "",
      u.phone || "",
      u.gender,
      u.userType,
      u.status,
      u.isQuit,
      u.dept?.deptName || "",
      u.remark || "",
    ]);

    // 追加 BOM 头部防乱码
    let csvContent = "\ufeff";
    csvContent += headers.join(",") + "\n";
    rows.forEach((row) => {
      // 避免逗号破坏 CSV 结构，用双引号包裹
      const escaped = row.map((val) => `"${String(val).replace(/"/g, '""')}"`);
      csvContent += escaped.join(",") + "\n";
    });

    return Buffer.from(csvContent, "utf8");
  }

  // 获取导入模板
  getImportTemplate() {
    const headers = ["账号(必填)", "昵称(必填)", "密码(必填)", "邮箱(选填)", "手机号(选填)", "性别(0未知1男2女)", "备注(选填)"];
    const example = ["test_user", "测试用户", "123456", "test@example.com", "13800138000", "1", "普通导入测试用户"];
    
    let csvContent = "\ufeff";
    csvContent += headers.join(",") + "\n";
    csvContent += example.map((val) => `"${val}"`).join(",") + "\n";
    
    return Buffer.from(csvContent, "utf8");
  }

  // 导入用户
  async importUsers(buffer: Buffer) {
    let text = buffer.toString("utf8");
    // 如果带 BOM，移除之
    if (text.charCodeAt(0) === 0xfeff) {
      text = text.substring(1);
    }

    const lines = text.split(/\r?\n/).map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length <= 1) {
      throw new BadRequestException("导入文件无有效数据");
    }

    const results = { successCount: 0, failCount: 0, errors: [] as string[] };
    const passwordHashCache = new Map<string, string>();

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i];
      // 解析 CSV 行（支持带双引号包裹，支持带逗号的数据内容）
      // 使用更稳健的正则表达式解析 CSV 行
      const fields: string[] = [];
      let currentField = "";
      let inQuotes = false;
      for (let c = 0; c < line.length; c++) {
        const char = line[c];
        if (char === '"') {
          if (inQuotes && line[c + 1] === '"') {
            currentField += '"';
            c++; // 跳过下一个引号
          } else {
            inQuotes = !inQuotes;
          }
        } else if (char === ',' && !inQuotes) {
          fields.push(currentField.trim());
          currentField = "";
        } else {
          currentField += char;
        }
      }
      fields.push(currentField.trim());

      if (fields.length < 3) {
        results.failCount++;
        results.errors.push(`第 ${i + 1} 行格式不正确，缺少必填字段`);
        continue;
      }

      const [username, nickname, rawPassword, email, phone, genderStr, remark] = fields;
      if (!username || !nickname || !rawPassword) {
        results.failCount++;
        results.errors.push(`第 ${i + 1} 行必填字段(账号/昵称/密码)为空`);
        continue;
      }

      // 判断用户是否已存在
      const exist = await this.prisma.sysUser.findUnique({ where: { username } });
      if (exist) {
        results.failCount++;
        results.errors.push(`第 ${i + 1} 行账号 [${username}] 已存在，跳过`);
        continue;
      }

      try {
        let password = passwordHashCache.get(rawPassword);
        if (!password) {
          password = await bcrypt.hash(rawPassword, 10);
          passwordHashCache.set(rawPassword, password);
        }

        const gender = genderStr ? parseInt(genderStr, 10) : 0;

        await this.prisma.sysUser.create({
          data: {
            username,
            nickname,
            password,
            email: email || null,
            phone: phone || null,
            gender: isNaN(gender) ? 0 : gender,
            remark: remark || null,
            status: 1, // 导入默认为正常状态
          },
        });
        results.successCount++;
      } catch (err: any) {
        results.failCount++;
        results.errors.push(`第 ${i + 1} 行导入失败: ${err.message}`);
      }
    }

    return results;
  }
}
