import {
  Injectable,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
} from "@nestjs/common";
import type { Redis } from "ioredis";
import { PrismaService } from "../../prisma/prisma.service";
import { RedisService } from "../../redis/redis.service";
import { CONFIG_DEFAULTS, GROUP, deepMerge } from "./config.defaults";
import type {
  JsonObject,
  EmailConfigValues,
  EmailTemplateConfigValues,
  LoginConfigValues,
  PasswordConfigValues,
  PaymentConfigValues,
  PublicConfig,
  PushConfigValues,
  RegisterConfigValues,
  SecurityConfigValues,
  SmsConfigValues,
  SystemConfigValues,
  ThirdPartyConfigValues,
  WechatMiniProgramConfigValues,
  WechatMpConfigValues,
} from "./config.types";

/**
 * 系统配置帮助类（对齐原版 SystemConfigHelper + SysConfigGroupServiceImpl）。
 *
 * 双层缓存：进程内 Map + Redis；通过 Redis 发布/订阅在多实例间失效，
 * 满足 agent.md 对多副本部署的一致性要求。typed getter 合并默认值，
 * 缺失键永不抛错；getPublicConfig 严格剔除密文。
 */
@Injectable()
export class SystemConfigService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(SystemConfigService.name);

  /** 进程内缓存：groupCode -> 已解析的存储值（不含默认值合并） */
  private readonly memCache = new Map<string, JsonObject>();

  /** 专用订阅连接（已订阅的 ioredis 连接无法再执行普通命令，必须 duplicate） */
  private subscriber?: Redis;

  private static readonly CACHE_PREFIX = "sys:config:cache:";
  private static readonly INVALIDATE_CHANNEL = "sys:config:invalidate";
  private static readonly CACHE_TTL = 3600;

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  async onModuleInit() {
    // 订阅跨实例失效通知
    try {
      this.subscriber = this.redis.getClient().duplicate();
      await this.subscriber.subscribe(SystemConfigService.INVALIDATE_CHANNEL);
      this.subscriber.on("message", (channel, message) => {
        if (channel === SystemConfigService.INVALIDATE_CHANNEL && message) {
          this.memCache.delete(message);
        }
      });
    } catch (e) {
      this.logger.warn(`配置失效订阅初始化失败：${(e as Error).message}`);
    }
    // 预热缓存（best-effort，数据库未就绪时不影响启动）
    await this.refreshAll().catch((e) =>
      this.logger.warn(`配置预热失败：${(e as Error).message}`),
    );
  }

  async onModuleDestroy() {
    try {
      await this.subscriber?.quit();
    } catch {
      /* ignore */
    }
  }

  // ----------------- 读取 -----------------

  /** 原始存储值（已解析 JSON，不合并默认值）。未配置返回 {}。 */
  async getRaw(groupCode: string): Promise<JsonObject> {
    const mem = this.memCache.get(groupCode);
    if (mem) return mem;

    const cacheKey = SystemConfigService.CACHE_PREFIX + groupCode;
    try {
      const cached = await this.redis.get(cacheKey);
      if (cached) {
        const parsed = this.safeParse(cached);
        this.memCache.set(groupCode, parsed);
        return parsed;
      }
    } catch {
      /* Redis 不可用时退回数据库 */
    }

    const row = await this.prisma.sysConfigGroup.findUnique({
      where: { groupCode },
    });
    const parsed = this.safeParse(row?.configValues ?? null);
    this.memCache.set(groupCode, parsed);
    this.redis
      .set(cacheKey, JSON.stringify(parsed), SystemConfigService.CACHE_TTL)
      .catch(() => undefined);
    return parsed;
  }

  /** 合并默认值后的强类型配置。 */
  async get<T = JsonObject>(groupCode: string): Promise<T> {
    const raw = await this.getRaw(groupCode);
    const defaults = CONFIG_DEFAULTS[groupCode] ?? {};
    return deepMerge(defaults, raw) as T;
  }

  getSystem(): Promise<SystemConfigValues> {
    return this.get<SystemConfigValues>(GROUP.SYSTEM);
  }
  getRegister(): Promise<RegisterConfigValues> {
    return this.get<RegisterConfigValues>(GROUP.REGISTER);
  }
  getLogin(): Promise<LoginConfigValues> {
    return this.get<LoginConfigValues>(GROUP.LOGIN);
  }
  getPassword(): Promise<PasswordConfigValues> {
    return this.get<PasswordConfigValues>(GROUP.PASSWORD);
  }
  getSecurity(): Promise<SecurityConfigValues> {
    return this.get<SecurityConfigValues>(GROUP.SECURITY);
  }
  getEmail(): Promise<EmailConfigValues> {
    return this.get<EmailConfigValues>(GROUP.EMAIL);
  }
  getEmailTemplates(): Promise<EmailTemplateConfigValues> {
    return this.get<EmailTemplateConfigValues>(GROUP.EMAIL_TEMPLATE);
  }
  getSms(): Promise<SmsConfigValues> {
    return this.get<SmsConfigValues>(GROUP.SMS);
  }
  getPush(): Promise<PushConfigValues> {
    return this.get<PushConfigValues>(GROUP.PUSH);
  }
  getThirdParty(): Promise<ThirdPartyConfigValues> {
    return this.get<ThirdPartyConfigValues>(GROUP.THIRD_PARTY);
  }
  getPayment(): Promise<PaymentConfigValues> {
    return this.get<PaymentConfigValues>(GROUP.PAYMENT);
  }
  getWechatMp(): Promise<WechatMpConfigValues> {
    return this.get<WechatMpConfigValues>(GROUP.WECHAT_MP);
  }
  getWechatMiniProgram(): Promise<WechatMiniProgramConfigValues> {
    return this.get<WechatMiniProgramConfigValues>(GROUP.WECHAT_MINI);
  }

  /** 公开配置：无密文，供登录/注册页等未登录场景消费。 */
  async getPublicConfig(): Promise<PublicConfig> {
    const [system, login, register, password, security] = await Promise.all([
      this.getSystem(),
      this.getLogin(),
      this.getRegister(),
      this.getPassword(),
      this.getSecurity(),
    ]);
    return {
      system: {
        siteName: system.siteName,
        siteDescription: system.siteDescription,
        logo: system.logo,
        watermarkEnabled: system.watermarkEnabled,
        watermarkType: system.watermarkType,
        watermarkOpacity: system.watermarkOpacity,
        watermarkCustomText: system.watermarkCustomText,
        notice: system.notice,
        footerHtml: system.footerHtml,
        icp: system.icp,
        copyright: system.copyright,
        version: system.version || "v1.0.0",
      },
      login: {
        captchaEnabled: login.captchaEnabled,
        captchaType: login.captchaType,
        rememberMe: login.rememberMe,
      },
      register: {
        enabled: register.enabled,
        verifyEmail: register.verifyEmail,
        verifyPhone: register.verifyPhone,
        needAudit: register.needAudit,
      },
      password: {
        minLength: password.minLength,
        maxLength: password.maxLength,
        requireUppercase: password.requireUppercase,
        requireLowercase: password.requireLowercase,
        requireNumber: password.requireNumber,
        requireSpecial: password.requireSpecial,
      },
      security: {
        encryptEnabled: security.encryptEnabled,
        disableDevtool: security.disableDevtool,
      },
    };
  }

  // ----------------- 缓存失效 -----------------

  /** 使某分组缓存失效：清进程内 + 清 Redis + 广播给其他实例。 */
  async invalidate(groupCode: string): Promise<void> {
    this.memCache.delete(groupCode);
    const cacheKey = SystemConfigService.CACHE_PREFIX + groupCode;
    try {
      await this.redis.del(cacheKey);
      await this.redis
        .getClient()
        .publish(SystemConfigService.INVALIDATE_CHANNEL, groupCode);
    } catch (e) {
      this.logger.warn(`配置缓存失效失败（${groupCode}）：${(e as Error).message}`);
    }
  }

  /** 全量刷新：清空并从数据库重载所有分组。 */
  async refreshAll(): Promise<void> {
    this.memCache.clear();
    const rows = await this.prisma.sysConfigGroup.findMany();
    for (const row of rows) {
      const parsed = this.safeParse(row.configValues ?? null);
      this.memCache.set(row.groupCode, parsed);
      await this.redis
        .set(
          SystemConfigService.CACHE_PREFIX + row.groupCode,
          JSON.stringify(parsed),
          SystemConfigService.CACHE_TTL,
        )
        .catch(() => undefined);
    }
  }

  private safeParse(val: string | null): JsonObject {
    if (!val) return {};
    try {
      const parsed = JSON.parse(val);
      return parsed && typeof parsed === "object" && !Array.isArray(parsed)
        ? (parsed as JsonObject)
        : {};
    } catch {
      return {};
    }
  }
}
