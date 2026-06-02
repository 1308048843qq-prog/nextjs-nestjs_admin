import { Controller, Get } from "@nestjs/common";
import { ApiTags, ApiOperation, ApiOkResponse } from "@nestjs/swagger";
import { HealthService } from "./health.service";

@ApiTags("health")
@Controller("health")
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  @ApiOperation({
    summary: "系统健康状况检查",
    description: "实时探针监测数据库（PostgreSQL）、缓存（Redis）及对象存储（S3/MinIO）等底层核心服务的运行健康度及延时状态",
  })
  @ApiOkResponse({
    description: "健康检查响应（包含总体状态及各项子依赖健康度）",
    schema: {
      type: "object",
      properties: {
        status: { type: "string", description: "总体状态 ('ok': 健康, 'degraded': 降级运行)", example: "ok" },
        timestamp: { type: "string", description: "健康状态采集时间戳", example: "2026-06-02T12:00:00.000Z" },
        uptime: { type: "number", description: "后端服务进程已运行时间（秒）", example: 3452.12 },
        services: {
          type: "object",
          description: "底层依赖服务状态",
          properties: {
            database: {
              type: "object",
              description: "数据库（PostgreSQL/Prisma）健康状态",
              properties: {
                status: { type: "string", description: "状态 ('ok' | 'error')", example: "ok" },
                error: { type: "string", description: "连接异常错误信息 (若无则为 undefined)", example: null },
              }
            },
            redis: {
              type: "object",
              description: "缓存（Redis）健康状态",
              properties: {
                status: { type: "string", description: "状态 ('ok' | 'error')", example: "ok" },
                error: { type: "string", description: "连接异常错误信息 (若无则为 undefined)", example: null },
              }
            },
            storage: {
              type: "object",
              description: "对象存储（S3/MinIO）健康状态",
              properties: {
                status: { type: "string", description: "状态 ('ok' | 'error')", example: "ok" },
                error: { type: "string", description: "连接异常错误信息 (若无则为 undefined)", example: null },
              }
            }
          }
        }
      }
    }
  })
  check() {
    return this.healthService.check();
  }
}
