import { Injectable, UnauthorizedException, BadRequestException, ConflictException, Logger } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { randomUUID } from "node:crypto";
import * as bcrypt from "bcryptjs";
import { PrismaService } from "../prisma/prisma.service";
import { LoginLogService } from "../sys/log/loginlog.service";
import { SessionService } from "../sys/monitor/session.service";
import { RedisService } from "../redis/redis.service";
import { SystemConfigService } from "../sys/config/system-config.service";
import { PasswordPolicyService } from "../sys/config/password-policy.service";
import { EmailService } from "../sys/email/email.service";
import { SmsService } from "../sys/sms/sms.service";
import { CaptchaService } from "./captcha.service";
import { CryptoService } from "./crypto.service";
import { PasswordStrategy } from "./strategies/password.strategy";
import { SmsStrategy } from "./strategies/sms.strategy";
import type { LoginStrategy } from "./strategies/login-strategy.interface";

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private readonly strategies: Map<string, LoginStrategy>;

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    private loginLogService: LoginLogService,
    private sessionService: SessionService,
    private redis: RedisService,
    private captchaService: CaptchaService,
    private passwordStrategy: PasswordStrategy,
    private smsStrategy: SmsStrategy,
    private systemConfig: SystemConfigService,
    private passwordPolicy: PasswordPolicyService,
    private emailService: EmailService,
    private smsService: SmsService,
    private cryptoService: CryptoService,
  ) {
    this.strategies = new Map<string, LoginStrategy>();
    this.strategies.set("password", this.passwordStrategy);
    this.strategies.set("sms", this.smsStrategy);
  }

  /** 通过策略工厂执行登录 */
  async login(
    loginType: string,
    params: Record<string, any>,
    ip: string,
    ua?: string,
    tenantCode?: string,
    rememberMe?: boolean,
  ) {
    const { browser, os } = this.parseUserAgent(ua);

    // 1. 定位租户
    let tenantId: number | null = null;
    if (tenantCode) {
      const tenant = await this.prisma.sysTenant.findUnique({
        where: { tenantCode },
      });
      if (!tenant || tenant.status !== 1) {
        throw new UnauthorizedException("租户不存在或已被禁用");
      }
      tenantId = tenant.id;
    }

    // 2. 分发到登录策略
    const strategy = this.strategies.get(loginType);
    if (!strategy) {
      throw new BadRequestException(`不支持的登录方式: ${loginType}`);
    }

    try {
      // 2.1 验证码受控：密码登录且开启验证码时，先校验图形验证码。
      if (loginType === "password") {
        const loginCfg = await this.systemConfig.getLogin();
        if (loginCfg.captchaEnabled) {
          const ok = await this.captchaService.verify(
            params.captchaKey,
            params.captchaCode,
          );
          if (!ok) {
            throw new UnauthorizedException("验证码错误或已过期");
          }
        }
      }

      const { userId } = await strategy.authenticate(params, tenantId);

      // 3. 加载用户并生成 Token
      const user = await this.prisma.sysUser.findUnique({ where: { id: userId } });
      if (!user) throw new UnauthorizedException("用户不存在");

      // 3.1 安全策略：单设备登录踢掉旧会话；按「记住我」选择令牌有效期。
      const security = await this.systemConfig.getSecurity();
      if (security.singleLogin) {
        await this.sessionService.removeByUserId(user.id);
      }
      const ttlMinutes = rememberMe
        ? security.rememberMeTtlMinutes
        : security.tokenTtlMinutes;

      const result = await this.generateTokenAndSession(
        user,
        ip,
        browser,
        os,
        ttlMinutes,
      );

      await this.loginLogService.create({
        username: user.username,
        ipaddr: ip,
        browser,
        os,
        status: 0,
        msg: "登录成功",
      });

      return result;
    } catch (error) {
      const identifier = params.username || params.phone || "unknown";
      await this.loginLogService.create({
        username: String(identifier),
        ipaddr: ip,
        browser,
        os,
        status: 1,
        msg: error instanceof Error ? error.message : "登录失败",
      });
      throw error;
    }
  }

  /** 生成 Token + 创建会话（公共逻辑） */
  private async generateTokenAndSession(
    user: { id: number; username: string; nickname: string | null; email: string | null; avatar: string | null; tenantId: number | null },
    ip: string,
    browser: string,
    os: string,
    ttlMinutes?: number,
  ) {
    const payload = {
      sub: user.id,
      username: user.username,
      tenantId: user.tenantId,
      jti: randomUUID(),
    };
    // 按安全配置的有效期签发；未配置时回退到 JwtModule 默认（env JWT_EXPIRES_IN）。
    const token =
      ttlMinutes && ttlMinutes > 0
        ? this.jwtService.sign(payload, { expiresIn: ttlMinutes * 60 })
        : this.jwtService.sign(payload);
    const decoded = this.jwtService.decode(token) as { exp: number };
    const ttl = decoded.exp - Math.floor(Date.now() / 1000);

    await this.sessionService.create(
      {
        jti: payload.jti,
        userId: user.id,
        username: user.username,
        ip,
        browser,
        os,
        loginAt: new Date().toISOString(),
        tenantId: user.tenantId ?? 0,
      },
      ttl,
    );

    return {
      token,
      user: {
        id: user.id,
        username: user.username,
        nickname: user.nickname,
        email: user.email,
        avatar: user.avatar,
        tenantId: user.tenantId,
      },
    };
  }

  async logout(jti?: string) {
    if (jti) {
      await this.sessionService.remove(jti);
    }
    return { success: true };
  }

  /** 发送短信验证码（存入 Redis，5 分钟有效）。scene 区分登录/注册，避免串用。 */
  async sendSmsCode(phone: string, scene: "login" | "register" = "login") {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const key = `sms:${scene}:${phone}`;

    // 存入 Redis，5 分钟过期
    await this.redis.set(key, code, 300);

    // 经短信通道异步下发：本地 console provider 打日志 + 落 SysSmsLog，
    // 填入阿里云/腾讯云凭证后自动切换为真实下发。
    await this.smsService.enqueue({
      phone,
      templateKey: "verifyCode",
      params: { code, expire: "5" },
      smsType: "verify_code",
      bizType: scene,
    });

    return { success: true, message: "验证码已发送" };
  }

  /**
   * 发送邮箱验证码（注册校验 / 重置密码共用），存入 Redis 5 分钟有效。
   * 走邮件队列异步发送；本地未配置 SMTP 时由 jsonTransport 兜底打日志。
   */
  async sendEmailCode(email: string, scene: "register" | "reset" = "register") {
    const code = String(Math.floor(100000 + Math.random() * 900000));
    const key = `email:code:${scene}:${email.toLowerCase()}`;
    await this.redis.set(key, code, 300);

    // 重置密码使用 resetPassword 模板，其余使用通用验证码模板。
    const templateCode = scene === "reset" ? "resetPassword" : "verifyCode";
    await this.emailService.sendByTemplate(templateCode, email, {
      code,
      expire: 5,
    });

    return { success: true, message: "验证码已发送至邮箱" };
  }

  /** 通过邮箱验证码重置密码：校验码 → 校验密码强度 → 改密 → 踢出所有会话。 */
  async resetPassword(data: { email: string; code: string; newPassword: string }) {
    const key = `email:code:reset:${data.email.toLowerCase()}`;
    const cached = await this.redis.get(key);
    if (!cached || cached !== data.code) {
      throw new BadRequestException("验证码错误或已过期");
    }

    const user = await this.prisma.sysUser.findFirst({
      where: { email: data.email, deleted: 0 },
    });
    if (!user) {
      throw new BadRequestException("该邮箱未绑定账号");
    }

    let decryptedPassword = data.newPassword;
    if (await this.cryptoService.isEnabled()) {
      try {
        decryptedPassword = await this.cryptoService.decrypt(data.newPassword);
      } catch (e) {
        throw new BadRequestException("密码密文解析失败");
      }
    }

    // 密码强度策略
    await this.passwordPolicy.validate(decryptedPassword);

    const hashed = await bcrypt.hash(decryptedPassword, 10);
    await this.prisma.sysUser.update({
      where: { id: user.id },
      data: { password: hashed },
    });

    // 验证码一次性使用；改密后踢出所有在线会话，强制重新登录。
    await this.redis.del(key);
    await this.sessionService.removeByUserId(user.id);

    return { success: true, message: "密码重置成功，请用新密码登录" };
  }

  /** 用户注册 */
  async register(data: {
    username: string;
    password: string;
    nickname?: string;
    email?: string;
    phone?: string;
    emailCode?: string;
    smsCode?: string;
    captchaKey: string;
    captchaCode: string;
    tenantCode?: string;
  }) {
    // 0. 注册总开关
    const regCfg = await this.systemConfig.getRegister();
    if (!regCfg.enabled) {
      throw new BadRequestException("当前未开放注册");
    }

    // 1. 校验验证码
    const captchaValid = await this.captchaService.verify(data.captchaKey, data.captchaCode);
    if (!captchaValid) {
      throw new BadRequestException("验证码错误或已过期");
    }

    // 1.5 邮箱验证码校验（开启「注册校验邮箱」时强制）
    if (regCfg.verifyEmail) {
      if (!data.email) {
        throw new BadRequestException("请填写邮箱");
      }
      if (!data.emailCode) {
        throw new BadRequestException("请填写邮箱验证码");
      }
      const emailKey = `email:code:register:${data.email.toLowerCase()}`;
      const cachedCode = await this.redis.get(emailKey);
      if (!cachedCode || cachedCode !== data.emailCode) {
        throw new BadRequestException("邮箱验证码错误或已过期");
      }
      await this.redis.del(emailKey);
    }

    // 1.6 手机验证码校验（开启「注册校验手机」时强制）
    if (regCfg.verifyPhone) {
      if (!data.phone) {
        throw new BadRequestException("请填写手机号");
      }
      if (!data.smsCode) {
        throw new BadRequestException("请填写手机验证码");
      }
      const smsKey = `sms:register:${data.phone}`;
      const cachedSms = await this.redis.get(smsKey);
      if (!cachedSms || cachedSms !== data.smsCode) {
        throw new BadRequestException("手机验证码错误或已过期");
      }
      await this.redis.del(smsKey);
    }

    let decryptedPassword = data.password;
    if (await this.cryptoService.isEnabled()) {
      try {
        decryptedPassword = await this.cryptoService.decrypt(data.password);
      } catch (e) {
        throw new BadRequestException("密码密文解析失败");
      }
    }

    // 2. 密码强度策略
    await this.passwordPolicy.validate(decryptedPassword);

    // 3. 检查用户名是否已存在
    const existing = await this.prisma.sysUser.findUnique({
      where: { username: data.username },
    });
    if (existing) {
      throw new ConflictException("用户名已存在");
    }

    // 4. 定位租户
    let tenantId: number | null = null;
    if (data.tenantCode) {
      const tenant = await this.prisma.sysTenant.findUnique({
        where: { tenantCode: data.tenantCode },
      });
      if (!tenant || tenant.status !== 1) {
        throw new BadRequestException("租户不存在或已被禁用");
      }
      tenantId = tenant.id;
    }

    // 5. 创建用户：按 needAudit 决定初始状态（true→待审核 0，false→直接启用 1）
    const status = regCfg.needAudit ? 0 : 1;
    const hashedPassword = await bcrypt.hash(decryptedPassword, 10);
    const user = await this.prisma.sysUser.create({
      data: {
        username: data.username,
        password: hashedPassword,
        nickname: data.nickname || data.username,
        email: data.email,
        phone: data.phone,
        tenantId,
        status,
      },
    });

    // 6. 分配默认角色（取自注册配置的 defaultRole）
    const roleCode = regCfg.defaultRole || "common";
    const defaultRole = await this.prisma.sysRole.findFirst({
      where: { code: roleCode, tenantId: tenantId ?? undefined, deleted: 0 },
    });
    if (defaultRole) {
      await this.prisma.sysUserRole.create({
        data: { userId: user.id, roleId: defaultRole.id },
      });
    }

    // 7. 注册欢迎邮件（尽力而为，失败不阻断注册）
    if (user.email) {
      this.emailService
        .sendByTemplate("welcome", user.email, {
          username: user.nickname || user.username,
        })
        .catch((e) =>
          this.logger.warn(`欢迎邮件发送失败: ${(e as Error).message}`),
        );
    }

    return {
      id: user.id,
      username: user.username,
      status: user.status,
      message: regCfg.needAudit
        ? "注册成功，请等待管理员审核"
        : "注册成功，请登录",
    };
  }

  async getUserInfo(userId: number) {
    const user = await this.prisma.sysUser.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        nickname: true,
        email: true,
        avatar: true,
        status: true,
        createdAt: true,
        deptId: true,
        dept: { select: { deptName: true } },
      },
    });

    if (!user) throw new UnauthorizedException("User not found");

    const userRoles = await this.prisma.sysUserRole.findMany({
      where: { userId },
      include: { role: true },
    });

    const roles = userRoles.map((ur) => ur.role.code);
    const roleIds = userRoles.map((ur) => ur.roleId);

    const userPosts = await this.prisma.sysUserPost.findMany({
      where: { userId },
      include: { post: true },
    });
    const posts = userPosts.map((up) => up.post.postName);

    const roleMenus = await this.prisma.sysRoleMenu.findMany({
      where: { roleId: { in: roleIds }, menu: { status: 1 } },
      include: { menu: true },
    });

    const permissions = [
      ...new Set(
        roleMenus
          .filter((rm) => rm.menu.type === 3 && rm.menu.permission)
          .map((rm) => rm.menu.permission!),
      ),
    ];

    const isSuperAdmin = roles.includes("super_admin");

    let menus;
    if (isSuperAdmin) {
      menus = await this.prisma.sysMenu.findMany({
        where: { status: 1, type: { in: [1, 2] } },
        orderBy: { sort: "asc" },
      });
    } else {
      const menuIds = [
        ...new Set(
          roleMenus
            .filter((rm) => [1, 2].includes(rm.menu.type))
            .map((rm) => rm.menuId),
        ),
      ];

      const directMenus = await this.prisma.sysMenu.findMany({
        where: { id: { in: menuIds }, status: 1 },
      });

      const allMenuIds = new Set(menuIds);
      for (const menu of directMenus) {
        let parentId = menu.parentId;
        while (parentId) {
          allMenuIds.add(parentId);
          const parent = await this.prisma.sysMenu.findUnique({
            where: { id: parentId },
            select: { parentId: true },
          });
          parentId = parent?.parentId ?? null;
        }
      }

      menus = await this.prisma.sysMenu.findMany({
        where: { id: { in: [...allMenuIds] }, status: 1, type: { in: [1, 2] } },
        orderBy: { sort: "asc" },
      });
    }

    const menuTree = this.buildTree(menus);

    return {
      user: {
        id: user.id,
        username: user.username,
        nickname: user.nickname,
        email: user.email,
        avatar: user.avatar,
        status: user.status,
        createdAt: user.createdAt,
        deptId: user.deptId,
        deptName: user.dept?.deptName ?? null,
      },
      roles,
      permissions,
      posts,
      menus: menuTree,
    };
  }

  private parseUserAgent(ua?: string): { browser: string; os: string } {
    if (!ua) return { browser: "Unknown", os: "Unknown" };

    let browser = "Unknown";
    let os = "Unknown";

    if (ua.includes("Windows")) os = "Windows";
    else if (ua.includes("Macintosh") || ua.includes("Mac OS X")) os = "macOS";
    else if (ua.includes("Linux")) os = "Linux";
    else if (ua.includes("Android")) os = "Android";
    else if (ua.includes("iPhone") || ua.includes("iPad")) os = "iOS";

    if (ua.includes("Chrome") && !ua.includes("Chromium") && !ua.includes("Edg")) browser = "Chrome";
    else if (ua.includes("Safari") && !ua.includes("Chrome")) browser = "Safari";
    else if (ua.includes("Firefox")) browser = "Firefox";
    else if (ua.includes("Edg")) browser = "Edge";
    else if (ua.includes("Postman")) browser = "Postman";
    else if (ua.includes("curl")) browser = "curl";

    return { browser, os };
  }

  private buildTree(
    menus: Array<{
      id: number;
      parentId: number | null;
      name: string;
      title: string;
      type: number;
      path: string | null;
      component: string | null;
      permission: string | null;
      icon: string | null;
      sort: number;
      visible: number;
      status: number;
      isFrame: number;
    }>,
    parentId: number | null = null,
  ): any[] {
    return menus
      .filter((m) => m.parentId === parentId)
      .sort((a, b) => a.sort - b.sort)
      .map((m) => ({
        id: m.id,
        parentId: m.parentId,
        name: m.name,
        title: m.title,
        type: m.type,
        path: m.path,
        component: m.component,
        permission: m.permission,
        icon: m.icon,
        sort: m.sort,
        visible: m.visible,
        status: m.status,
        isFrame: m.isFrame,
        children: this.buildTree(menus, m.id),
      }));
  }
}
