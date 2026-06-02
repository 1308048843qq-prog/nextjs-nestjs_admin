import { Injectable, Logger } from "@nestjs/common";
import { randomInt } from "node:crypto";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { PrismaService } from "../../prisma/prisma.service";
import { SystemConfigService } from "../config/system-config.service";
import type { SmsConfigValues } from "../config/config.types";
import type { SmsProvider, SmsSendInput, SmsSendResult } from "./sms.types";
import { ConsoleSmsProvider } from "./providers/console.provider";
import { AliyunSmsProvider } from "./providers/aliyun.provider";
import { TencentSmsProvider } from "./providers/tencent.provider";
import { RequestContext } from "../../common/context/request-context";

/**
 * 短信服务（对齐原版多服务商短信能力）。
 *
 * - 按 sms 配置组的 provider + 凭证存在性选择通道；缺凭证回退 console，
 *   保证本地无密钥也能跑通验证码登录链路。
 * - 发送统一经 `sys_sms` 队列异步消费、失败重试；`test()` 同步直发即时反馈。
 * - 每次下发结果写入 SysSmsLog 审计（无论通道）。
 */
@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);
  private readonly consoleProvider = new ConsoleSmsProvider();
  private readonly aliyunProvider = new AliyunSmsProvider();
  private readonly tencentProvider = new TencentSmsProvider();

  constructor(
    @InjectQueue("sys_sms") private readonly queue: Queue,
    private readonly prisma: PrismaService,
    private readonly systemConfig: SystemConfigService,
  ) {}

  /** 入队异步发送（带重试）。 */
  async enqueue(input: SmsSendInput): Promise<void> {
    const ctx = RequestContext.get();
    await this.queue.add("send", {
      ...input,
      tenantId: input.tenantId ?? ctx?.tenantId ?? 0,
      userId: input.userId ?? ctx?.userId ?? 0,
    }, {
      attempts: 3,
      backoff: { type: "exponential", delay: 5000 },
      removeOnComplete: 200,
      removeOnFail: 500,
    });
  }

  /** 同步发送并落库审计（供消费者与测试按钮调用）。 */
  async dispatch(input: SmsSendInput): Promise<SmsSendResult> {
    const cfg = await this.systemConfig.getSms();
    const provider = this.pickProvider(cfg);
    let result: SmsSendResult;
    try {
      result = await provider.send(input, cfg);
    } catch (e) {
      result = { success: false, message: (e as Error).message };
    }
    await this.writeLog(input, cfg, provider.name, result);
    return { ...result, message: result.message ?? provider.name };
  }

  /** 发送测试短信（不写登录 Redis，仅验证通道连通性）。 */
  async test(phone: string): Promise<SmsSendResult> {
    const code = String(randomInt(100000, 1000000));
    return this.dispatch({
      phone,
      templateKey: "verifyCode",
      params: { code, expire: "5" },
      smsType: "test",
      bizType: "test",
    });
  }

  /** 最近短信发送记录（监控/配置面板用）。 */
  async findLogs(params: {
    phone?: string;
    status?: number;
    page?: number;
    pageSize?: number;
  }) {
    const where: { phone?: { contains: string }; status?: number } = {};
    if (params.phone) where.phone = { contains: params.phone };
    if (params.status !== undefined && !Number.isNaN(params.status)) {
      where.status = params.status;
    }
    const page = params.page || 1;
    const pageSize = params.pageSize || 10;
    const [items, total] = await Promise.all([
      this.prisma.sysSmsLog.findMany({
        where,
        orderBy: { id: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.sysSmsLog.count({ where }),
    ]);
    return { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
  }

  private pickProvider(cfg: SmsConfigValues): SmsProvider {
    if (
      cfg.provider === "aliyun" &&
      cfg.aliyun?.accessKeyId &&
      cfg.aliyun?.accessKeySecret
    ) {
      return this.aliyunProvider;
    }
    if (
      cfg.provider === "tencent" &&
      cfg.tencent?.secretId &&
      cfg.tencent?.secretKey &&
      cfg.tencent?.sdkAppId
    ) {
      return this.tencentProvider;
    }
    return this.consoleProvider;
  }

  private async writeLog(
    input: SmsSendInput,
    cfg: SmsConfigValues,
    providerName: string,
    result: SmsSendResult,
  ): Promise<void> {
    try {
      await this.prisma.sysSmsLog.create({
        data: {
          phone: input.phone,
          content: result.content ?? null,
          smsType: input.smsType ?? "verify_code",
          templateId:
            (cfg.templates as Record<string, string>)?.[input.templateKey] ||
            input.templateKey,
          templateParams: JSON.stringify(input.params),
          provider: providerName,
          status: result.success ? 1 : 2,
          resultMsg: result.message ?? null,
          bizId: result.bizId ?? null,
          sendTime: new Date(),
          userId: input.userId ?? null,
          bizType: input.bizType ?? null,
          ip: input.ip ?? null,
        },
      });
    } catch (e) {
      this.logger.warn(`短信日志落库失败：${(e as Error).message}`);
    }
  }
}
