import { Injectable, Logger } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { createTransport } from "nodemailer";
import { SystemConfigService } from "../config/system-config.service";
import type { EmailTemplateItem } from "../config/config.types";
import { RequestContext } from "../../common/context/request-context";

/** 一封待发送邮件的最小载荷（入队/直发共用）。 */
export interface MailPayload {
  to: string;
  subject: string;
  html: string;
  tenantId?: number;
  userId?: number;
}

export interface SendResult {
  /** smtp—真实投递；json—本地兜底（仅打日志，不真正送达）。 */
  mode: "smtp" | "json";
  messageId?: string;
  /** json 模式下的报文预览，便于本地联调。 */
  preview?: string;
}

/**
 * 邮件服务（对齐原版邮件发送能力）。
 *
 * - transport 从 email 配置组动态构建：未启用或未填 host 时回退到 nodemailer
 *   `jsonTransport`（不真正投递、只把报文打到日志），保证本地无 SMTP 也能跑通。
 * - 发送统一经 BullMQ（`sys_email` 队列）异步消费、失败重试，不阻塞请求线程；
 *   `test()` 走同步直发以便测试按钮即时反馈。
 * - 模板取自 emailTemplate 配置组，`{var}` 占位在入队时即渲染。
 */
@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);

  constructor(
    @InjectQueue("sys_email") private readonly queue: Queue,
    private readonly systemConfig: SystemConfigService,
  ) {}

  /** 入队一封邮件，由消费者异步发送（带重试）。 */
  async enqueue(payload: MailPayload): Promise<void> {
    const ctx = RequestContext.get();
    await this.queue.add("send", {
      ...payload,
      tenantId: payload.tenantId ?? ctx?.tenantId ?? 0,
      userId: payload.userId ?? ctx?.userId ?? 0,
    }, {
      attempts: 3,
      backoff: { type: "exponential", delay: 5000 },
      removeOnComplete: 100,
      removeOnFail: 200,
    });
  }

  /**
   * 用模板发送：从 emailTemplate 组取 code 对应模板，渲染后入队。
   * 自动注入 {siteName}，模板缺失时记录告警并跳过（不抛错）。
   */
  async sendByTemplate(
    code: string,
    to: string,
    vars: Record<string, string | number> = {},
  ): Promise<void> {
    const tpl = await this.findTemplate(code);
    if (!tpl) {
      this.logger.warn(`邮件模板「${code}」不存在，跳过发送`);
      return;
    }
    const sys = await this.systemConfig.getSystem();
    const merged = { siteName: sys.siteName, ...vars };
    await this.enqueue({
      to,
      subject: this.render(tpl.subject, merged),
      html: this.render(tpl.body, merged),
    });
  }

  /** 同步直发一封邮件并返回结果（供测试按钮即时反馈）。失败抛出。 */
  async sendNow(payload: MailPayload): Promise<SendResult> {
    const { transport, mode } = await this.buildTransport();
    const cfg = await this.systemConfig.getEmail();
    const fromAddress = cfg.from || cfg.username;
    const from = fromAddress
      ? cfg.fromName
        ? `"${cfg.fromName}" <${fromAddress}>`
        : fromAddress
      : undefined;

    const info = (await transport.sendMail({
      from,
      to: payload.to,
      subject: payload.subject,
      html: payload.html,
    })) as unknown as { messageId?: string; message?: Buffer | string };

    if (mode === "json") {
      let preview: string | undefined;
      if (typeof info.message === "string") preview = info.message;
      else if (info.message) preview = info.message.toString("utf8");
      this.logger.log(
        `[Email/json] 未配置 SMTP，仅本地打印：to=${payload.to} subject=${payload.subject}`,
      );
      return { mode, messageId: info.messageId, preview };
    }
    this.logger.log(`[Email/smtp] 已投递：to=${payload.to} subject=${payload.subject}`);
    return { mode, messageId: info.messageId };
  }

  /** 发送一封测试邮件，校验当前 SMTP 配置是否可用。 */
  async test(to: string): Promise<SendResult> {
    const sys = await this.systemConfig.getSystem();
    return this.sendNow({
      to,
      subject: `【${sys.siteName}】测试邮件`,
      html: `<p>这是一封来自 <b>${sys.siteName}</b> 的测试邮件。</p><p>若你收到此邮件，说明邮件服务配置正确。</p>`,
    });
  }

  // ----------------- 内部 -----------------

  /** 按配置构建 transport：未启用/缺 host 时回退 jsonTransport。 */
  private async buildTransport() {
    const cfg = await this.systemConfig.getEmail();
    if (!cfg.enabled || !cfg.host) {
      return { transport: createTransport({ jsonTransport: true }), mode: "json" as const };
    }
    return {
      transport: createTransport({
        host: cfg.host,
        port: cfg.port || 465,
        secure: cfg.secure !== false,
        auth: cfg.username ? { user: cfg.username, pass: cfg.password } : undefined,
      }),
      mode: "smtp" as const,
    };
  }

  private async findTemplate(code: string): Promise<EmailTemplateItem | undefined> {
    const { templates } = await this.systemConfig.getEmailTemplates();
    return Array.isArray(templates)
      ? templates.find((x) => x.code === code)
      : undefined;
  }

  /** 渲染 `{var}` 占位，未提供的占位原样保留。 */
  private render(tpl: string, vars: Record<string, string | number>): string {
    return (tpl ?? "").replace(/\{(\w+)\}/g, (_m, k: string) =>
      vars[k] !== undefined && vars[k] !== null ? String(vars[k]) : `{${k}}`,
    );
  }
}
