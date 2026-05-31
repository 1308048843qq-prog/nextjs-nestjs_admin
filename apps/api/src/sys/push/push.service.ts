import { Injectable, Logger } from "@nestjs/common";
import { createHmac } from "node:crypto";
import { SystemConfigService } from "../config/system-config.service";
import type { WebhookProviderValues } from "../config/config.types";

export interface PushSendResult {
  channel: string;
  success: boolean;
  message?: string;
}

/**
 * Webhook 消息推送（钉钉 / 飞书 / 企业微信）。
 * 仅用 node:crypto 签名 + 全局 fetch，无 SDK。未启用任何通道时本地打印兜底。
 * 加签密钥（secret）存在时按各平台规则加签。
 */
@Injectable()
export class PushService {
  private readonly logger = new Logger(PushService.name);

  constructor(private readonly systemConfig: SystemConfigService) {}

  /** 发送测试推送到所有已启用通道。 */
  async test(message?: string): Promise<PushSendResult[]> {
    const text = message || "【测试推送】这是一条来自配置中心的测试消息。";
    return this.pushText(text);
  }

  /** 推送纯文本到所有「已启用且填了 webhook」的通道。 */
  async pushText(content: string): Promise<PushSendResult[]> {
    const cfg = await this.systemConfig.getPush();
    const tasks: Promise<PushSendResult>[] = [];
    if (cfg.dingtalk?.enabled && cfg.dingtalk.webhook) {
      tasks.push(this.sendDingtalk(cfg.dingtalk, content));
    }
    if (cfg.feishu?.enabled && cfg.feishu.webhook) {
      tasks.push(this.sendFeishu(cfg.feishu, content));
    }
    if (cfg.wechatWork?.enabled && cfg.wechatWork.webhook) {
      tasks.push(this.sendWechatWork(cfg.wechatWork, content));
    }
    if (tasks.length === 0) {
      this.logger.log(`[Push/console] ${content}`);
      return [
        { channel: "console", success: true, message: "未启用任何 Webhook，已本地打印" },
      ];
    }
    return Promise.all(tasks);
  }

  /** 钉钉自定义机器人：加签 timestamp + HMAC-SHA256(base64)。 */
  private async sendDingtalk(
    cfg: WebhookProviderValues,
    content: string,
  ): Promise<PushSendResult> {
    try {
      let url = cfg.webhook;
      if (cfg.secret) {
        const timestamp = Date.now();
        const sign = createHmac("sha256", cfg.secret)
          .update(`${timestamp}\n${cfg.secret}`)
          .digest("base64");
        url += `${url.includes("?") ? "&" : "?"}timestamp=${timestamp}&sign=${encodeURIComponent(sign)}`;
      }
      const resp = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ msgtype: "text", text: { content } }),
      });
      const data = (await resp.json()) as { errcode?: number; errmsg?: string };
      return {
        channel: "dingtalk",
        success: data.errcode === 0,
        message: data.errmsg,
      };
    } catch (e) {
      return { channel: "dingtalk", success: false, message: (e as Error).message };
    }
  }

  /** 飞书自定义机器人：加签 key = `${ts}\n${secret}`，对空串签名。 */
  private async sendFeishu(
    cfg: WebhookProviderValues,
    content: string,
  ): Promise<PushSendResult> {
    try {
      const body: Record<string, unknown> = {
        msg_type: "text",
        content: { text: content },
      };
      if (cfg.secret) {
        const timestamp = Math.floor(Date.now() / 1000);
        const sign = createHmac("sha256", `${timestamp}\n${cfg.secret}`)
          .update("")
          .digest("base64");
        body.timestamp = String(timestamp);
        body.sign = sign;
      }
      const resp = await fetch(cfg.webhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await resp.json()) as {
        code?: number;
        StatusCode?: number;
        msg?: string;
      };
      const success = data.code === 0 || data.StatusCode === 0;
      return { channel: "feishu", success, message: data.msg };
    } catch (e) {
      return { channel: "feishu", success: false, message: (e as Error).message };
    }
  }

  /** 企业微信群机器人：webhook 自带 key，无需额外加签。 */
  private async sendWechatWork(
    cfg: WebhookProviderValues,
    content: string,
  ): Promise<PushSendResult> {
    try {
      const resp = await fetch(cfg.webhook, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ msgtype: "text", text: { content } }),
      });
      const data = (await resp.json()) as { errcode?: number; errmsg?: string };
      return {
        channel: "wechatWork",
        success: data.errcode === 0,
        message: data.errmsg,
      };
    } catch (e) {
      return { channel: "wechatWork", success: false, message: (e as Error).message };
    }
  }
}
