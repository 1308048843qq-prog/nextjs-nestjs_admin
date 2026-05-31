import { Injectable, UnauthorizedException } from "@nestjs/common";
import { RedisService } from "../redis/redis.service";
import { SystemConfigService } from "../sys/config/system-config.service";

/**
 * 登录失败锁定（Redis 计数）。遵循 login 配置组的 maxRetryCount / lockTime：
 * 连续失败达到 maxRetryCount 次后，账号在 lockTime 分钟内禁止再次登录。
 * maxRetryCount<=0 表示不限制。键：login:fail:${tenantId}:${username}。
 */
@Injectable()
export class LoginAttemptService {
  constructor(
    private readonly redis: RedisService,
    private readonly systemConfig: SystemConfigService,
  ) {}

  private key(tenantId: number, username: string): string {
    return `login:fail:${tenantId}:${username}`;
  }

  /** 登录前检查：已达锁定阈值则抛出含剩余时间的异常。 */
  async assertNotLocked(tenantId: number, username: string): Promise<void> {
    const { maxRetryCount } = await this.systemConfig.getLogin();
    if (!maxRetryCount || maxRetryCount <= 0) return;

    const k = this.key(tenantId, username);
    const cur = Number(await this.redis.get(k)) || 0;
    if (cur >= maxRetryCount) {
      const ttl = await this.redis.getClient().ttl(k);
      const mins = ttl > 0 ? Math.ceil(ttl / 60) : 1;
      throw new UnauthorizedException(`账号已锁定，请 ${mins} 分钟后再试`);
    }
  }

  /** 记录一次失败：自增并维持锁定窗口。 */
  async recordFailure(tenantId: number, username: string): Promise<void> {
    const { maxRetryCount, lockTime } = await this.systemConfig.getLogin();
    if (!maxRetryCount || maxRetryCount <= 0) return;

    const k = this.key(tenantId, username);
    const windowSec = (lockTime && lockTime > 0 ? lockTime : 30) * 60;
    const n = await this.redis.getClient().incr(k);
    // 首次失败或刚达阈值时，刷新过期窗口，确保锁定时长可控。
    if (n === 1 || n >= maxRetryCount) {
      await this.redis.getClient().expire(k, windowSec);
    }
  }

  /** 登录成功，清零计数。 */
  async clear(tenantId: number, username: string): Promise<void> {
    await this.redis.del(this.key(tenantId, username));
  }
}
