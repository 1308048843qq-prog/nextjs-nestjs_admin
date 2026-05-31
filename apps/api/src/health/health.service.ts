import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { RedisService } from "../redis/redis.service";
import { StorageService } from "../storage/storage.service";

type ProbeResult = { status: "ok" | "error"; error?: string };

@Injectable()
export class HealthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly storage: StorageService,
  ) {}

  async check() {
    const [database, redis, storage] = await Promise.all([
      this.probe(() => this.prisma.$queryRaw`SELECT 1`),
      this.probe(async () => {
        const pong = await this.redis.ping();
        if (pong !== "PONG") throw new Error(`unexpected ping reply: ${pong}`);
      }),
      this.probe(() => this.storage.headBucket()),
    ]);

    const services = { database, redis, storage };
    const allOk = Object.values(services).every((s) => s.status === "ok");

    return {
      status: allOk ? "ok" : "degraded",
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      services,
    };
  }

  private async probe(fn: () => Promise<unknown>): Promise<ProbeResult> {
    try {
      await fn();
      return { status: "ok" };
    } catch (err) {
      return { status: "error", error: (err as Error).message };
    }
  }
}
