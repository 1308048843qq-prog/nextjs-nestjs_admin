import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from "@nestjs/common";
import { Observable } from "rxjs";
import { tap, catchError } from "rxjs/operators";
import { PrismaService } from "../../prisma/prisma.service";

/**
 * API 访问日志拦截器
 * 记录所有 API 请求的 method / path / 耗时 / 状态码到 SysApiAccessLog 表
 * 用于接口调用分析、性能监控
 */
@Injectable()
export class ApiAccessLogInterceptor implements NestInterceptor {
  constructor(private prisma: PrismaService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const httpContext = context.switchToHttp();
    const request = httpContext.getRequest();
    const response = httpContext.getResponse();

    const { method, url, ip } = request;

    // 排除健康检查等高频路由
    if (url.includes("/health") || url.includes("/favicon")) {
      return next.handle();
    }

    const startTime = new Date();

    return next.handle().pipe(
      tap(() => {
        this.saveAccessLog(
          startTime,
          method,
          url,
          ip,
          response.statusCode,
          true,
          request.user?.sub || request.user?.id,
        );
      }),
      catchError((error) => {
        const statusCode = error?.status || error?.response?.statusCode || 500;
        this.saveAccessLog(
          startTime,
          method,
          url,
          ip,
          statusCode,
          false,
          request.user?.sub || request.user?.id,
        );
        throw error;
      }),
    );
  }

  private async saveAccessLog(
    startTime: Date,
    method: string,
    apiPath: string,
    ip: string,
    statusCode: number,
    success: boolean,
    userId?: number,
  ) {
    try {
      const endTime = new Date();
      const costTime = BigInt(endTime.getTime() - startTime.getTime());

      await (this.prisma as any).sysApiAccessLog.create({
        data: {
          startTime,
          endTime,
          apiPath,
          method,
          statusCode,
          success: success ? 1 : 0,
          costTime,
          ip: ip || "127.0.0.1",
          userId: userId || null,
        },
      });
    } catch (err) {
      // 静默失败，避免日志写入失败影响业务
      console.error("Failed to save API access log:", err);
    }
  }
}
