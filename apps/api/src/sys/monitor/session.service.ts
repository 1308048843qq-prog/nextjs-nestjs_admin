import { Injectable } from "@nestjs/common";
import { RedisService } from "../../redis/redis.service";
import { RequestContext } from "../../common/context/request-context";

/** 在线会话记录，序列化后存入 Redis（key 为 online:${jti}）。 */
export interface Session {
  jti: string;
  userId: number;
  username: string;
  ip: string;
  browser: string;
  os: string;
  loginAt: string;
  tenantId: number; // 所属租户，用于在线用户监控的租户隔离
}

@Injectable()
export class SessionService {
  constructor(private redis: RedisService) {}

  private key(jti: string): string {
    return `online:${jti}`;
  }

  /** 登录成功后写入会话，ttl 与 JWT 过期时间对齐。 */
  async create(rec: Session, ttlSeconds: number): Promise<void> {
    await this.redis.set(this.key(rec.jti), JSON.stringify(rec), ttlSeconds);
  }

  /** 判断会话是否仍然有效（用于每请求的会话闸门）。 */
  async exists(jti: string): Promise<boolean> {
    const n = await this.redis.getClient().exists(this.key(jti));
    return n > 0;
  }

  /** 强制下线 / 登出：删除指定会话。 */
  async remove(jti: string): Promise<void> {
    await this.redis.del(this.key(jti));
  }

  /** 列出全部在线会话，支持按用户名 / IP 子串过滤。非超级管理员仅可见本租户会话。 */
  async list(filter?: {
    username?: string;
    ipaddr?: string;
  }): Promise<Session[]> {
    const client = this.redis.getClient();
    const keys: string[] = [];
    const stream = client.scanStream({ match: "online:*", count: 100 });
    await new Promise<void>((resolve, reject) => {
      stream.on("data", (batch: string[]) => {
        for (const k of batch) keys.push(k);
      });
      stream.on("end", () => resolve());
      stream.on("error", (err) => reject(err));
    });

    if (keys.length === 0) return [];

    const values = await client.mget(keys);
    let sessions: Session[] = [];
    for (const v of values) {
      if (!v) continue;
      try {
        sessions.push(JSON.parse(v) as Session);
      } catch {
        // 跳过无法解析的脏数据
      }
    }

    // 租户隔离：非超级管理员仅能看到本租户的在线会话
    const ctx = RequestContext.get();
    if (ctx && !ctx.isSuperAdmin) {
      sessions = sessions.filter((s) => (s.tenantId ?? 0) === ctx.tenantId);
    }

    if (filter?.username) {
      const kw = filter.username;
      sessions = sessions.filter((s) => s.username?.includes(kw));
    }
    if (filter?.ipaddr) {
      const kw = filter.ipaddr;
      sessions = sessions.filter((s) => s.ip?.includes(kw));
    }
    return sessions;
  }

  /** 删除某个用户的全部在线会话（如禁用 / 删除用户时调用）。 */
  async removeByUserId(userId: number): Promise<void> {
    const sessions = await this.list();
    const targets = sessions.filter((s) => s.userId === userId);
    await Promise.all(targets.map((s) => this.remove(s.jti)));
  }
}
