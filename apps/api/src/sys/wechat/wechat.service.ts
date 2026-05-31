import { BadRequestException, Injectable, Logger } from "@nestjs/common";
import { SystemConfigService } from "../config/system-config.service";
import { RedisService } from "../../redis/redis.service";

/**
 * 微信公众号服务：access_token 获取（Redis 缓存）+ 自定义菜单发布。
 * 菜单本身存在 wechatMp 配置组的 menu 字段（前端本地增删改），此处负责推送到微信。
 */
@Injectable()
export class WechatService {
  private readonly logger = new Logger(WechatService.name);

  constructor(
    private readonly systemConfig: SystemConfigService,
    private readonly redis: RedisService,
  ) {}

  /** 发布已配置的自定义菜单到公众号。 */
  async publishMenu(): Promise<{ success: boolean; message: string }> {
    const cfg = await this.systemConfig.getWechatMp();
    if (!cfg.enabled || !cfg.appId || !cfg.appSecret) {
      throw new BadRequestException("请先启用并填写公众号 AppID / AppSecret");
    }
    if (!Array.isArray(cfg.menu) || cfg.menu.length === 0) {
      throw new BadRequestException("菜单为空，请先配置菜单");
    }

    const token = await this.getAccessToken(cfg.appId, cfg.appSecret);
    const resp = await fetch(
      `https://api.weixin.qq.com/cgi-bin/menu/create?access_token=${token}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ button: cfg.menu }),
      },
    );
    const data = (await resp.json()) as { errcode?: number; errmsg?: string };
    if (data.errcode && data.errcode !== 0) {
      this.logger.warn(`公众号菜单发布失败：${data.errcode} ${data.errmsg}`);
      return { success: false, message: `${data.errcode}: ${data.errmsg}` };
    }
    return { success: true, message: "菜单发布成功" };
  }

  /** 获取并缓存 access_token（按 expires_in 提前 200s 过期）。 */
  private async getAccessToken(appId: string, appSecret: string): Promise<string> {
    const cacheKey = `wechat:mp:token:${appId}`;
    const cached = await this.redis.get(cacheKey);
    if (cached) return cached;

    const resp = await fetch(
      `https://api.weixin.qq.com/cgi-bin/token?grant_type=client_credential&appid=${appId}&secret=${appSecret}`,
    );
    const data = (await resp.json()) as {
      access_token?: string;
      expires_in?: number;
      errcode?: number;
      errmsg?: string;
    };
    if (!data.access_token) {
      throw new BadRequestException(
        `获取 access_token 失败：${data.errcode} ${data.errmsg}`,
      );
    }
    await this.redis.set(
      cacheKey,
      data.access_token,
      Math.max(60, (data.expires_in ?? 7200) - 200),
    );
    return data.access_token;
  }
}
