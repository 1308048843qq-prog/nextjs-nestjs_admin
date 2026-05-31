import { Injectable } from "@nestjs/common";
import { RedisService } from "../../redis/redis.service";

/** 从 redis INFO 中挑选展示的字段。 */
const INFO_KEYS = [
  "redis_version",
  "uptime_in_seconds",
  "connected_clients",
  "used_memory",
  "used_memory_human",
  "maxmemory",
  "maxmemory_human",
  "used_memory_peak_human",
  "mem_fragmentation_ratio",
  "total_commands_processed",
  "instantaneous_ops_per_sec",
  "keyspace_hits",
  "keyspace_misses",
] as const;

@Injectable()
export class CacheService {
  constructor(private redis: RedisService) {}

  async getInfo() {
    const client = this.redis.getClient();
    const raw = await client.info();

    const parsed: Record<string, string> = {};
    for (const line of raw.split(/\r?\n/)) {
      if (!line || line.startsWith("#")) continue;
      const idx = line.indexOf(":");
      if (idx === -1) continue;
      parsed[line.slice(0, idx)] = line.slice(idx + 1);
    }

    const info: Record<string, string> = {};
    for (const k of INFO_KEYS) {
      info[k] = parsed[k] ?? "";
    }

    const dbSize = await client.dbsize();
    return { info, dbSize };
  }

  // 获取 Redis 中所有的 Key
  async getKeys(): Promise<string[]> {
    const client = this.redis.getClient();
    // 使用 scanStream 避免大 keys 阻塞 Redis，且在 windows 兼容性好
    return new Promise((resolve) => {
      const keys: string[] = [];
      const stream = client.scanStream({ match: "*", count: 100 });
      stream.on("data", (resultKeys) => {
        keys.push(...resultKeys);
      });
      stream.on("end", () => {
        resolve(keys.sort());
      });
    });
  }

  // 按 pattern 过滤 keys
  async getKeysByPattern(pattern: string): Promise<string[]> {
    const client = this.redis.getClient();
    const match = pattern && pattern.trim() ? pattern.trim() : "*";
    return new Promise((resolve) => {
      const keys: string[] = [];
      const stream = client.scanStream({ match, count: 100 });
      stream.on("data", (resultKeys) => {
        keys.push(...resultKeys);
      });
      stream.on("end", () => {
        resolve(keys.sort());
      });
    });
  }

  // 获取单个 key 的值、类型、TTL
  async getValue(key: string) {
    const client = this.redis.getClient();
    const type = await client.type(key);
    const ttl = await client.ttl(key);

    let value: unknown;
    switch (type) {
      case "string":
        value = await client.get(key);
        break;
      case "list":
        value = await client.lrange(key, 0, 99);
        break;
      case "set":
        value = await client.smembers(key);
        break;
      case "zset":
        value = await client.zrange(key, 0, 99, "WITHSCORES");
        break;
      case "hash":
        value = await client.hgetall(key);
        break;
      default:
        value = null;
    }

    return { key, type, ttl, value };
  }

  // 根据具体的键或前缀清理缓存
  async deleteCache(keyOrPrefix: string) {
    const client = this.redis.getClient();
    if (!keyOrPrefix || keyOrPrefix.trim() === "") {
      // 若为空，清理所有（测试用）
      await client.flushdb();
      return { success: true };
    }

    // 判断是精确的 key 还是包含 * 的前缀
    if (keyOrPrefix.includes("*")) {
      const keys = await client.keys(keyOrPrefix);
      if (keys.length > 0) {
        await client.del(...keys);
      }
    } else {
      // 默认模糊匹配前缀形式，如果传来的不是 *，支持前缀清理和精确清理
      const keys = await client.keys(keyOrPrefix + "*");
      if (keys.length > 0) {
        await client.del(...keys);
      }
      // 再以防万一直接删一次精确 key
      await client.del(keyOrPrefix);
    }
    return { success: true };
  }
}
