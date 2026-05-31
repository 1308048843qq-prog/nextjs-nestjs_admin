import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from "@nestjs/common";
import { Observable, throwError } from "rxjs";
import { tap, catchError } from "rxjs/operators";
import { OperLogService } from "../../sys/log/operlog.service";

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  constructor(private operLogService: OperLogService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const httpContext = context.switchToHttp();
    const request = httpContext.getRequest();
    const { method, url } = request;

    // 只记录写操作 (POST, PUT, DELETE, PATCH)
    const isWriteOperation = ["POST", "PUT", "DELETE", "PATCH"].includes(method);
    if (!isWriteOperation) {
      return next.handle();
    }

    // 排除健康检查、登录等不需要记录的 URL
    if (url.includes("/health") || url.includes("/auth/login")) {
      return next.handle();
    }

    const startTime = Date.now();

    return next.handle().pipe(
      tap((response) => {
        const costTime = Date.now() - startTime;
        this.saveLog(request, context, response, null, costTime);
      }),
      catchError((error) => {
        const costTime = Date.now() - startTime;
        this.saveLog(request, context, null, error, costTime);
        return throwError(() => error);
      }),
    );
  }

  private async saveLog(
    request: any,
    context: ExecutionContext,
    response: any,
    error: any,
    costTime: number,
  ) {
    try {
      const username = request.user?.username || "匿名用户";
      const controllerName = context.getClass().name;
      const handlerName = context.getHandler().name;
      const methodSignature = `${controllerName}.${handlerName}`;

      let status = 0; // 0-正常
      let errorMsg = null;

      if (error) {
        status = 1; // 1-异常
        errorMsg = error.message || error.toString();
      }

      const title = this.getModuleTitle(controllerName);
      const businessType = this.getBusinessType(request.method);

      const operParam = this.safeStringify(request.body);
      const jsonResult = this.safeStringify(response);

      await this.operLogService.create({
        title,
        businessType,
        method: methodSignature,
        requestMethod: request.method,
        operName: username,
        operUrl: request.url,
        operIp: request.ip || request.connection?.remoteAddress || "127.0.0.1",
        operParam,
        jsonResult,
        status,
        errorMsg,
        costTime: BigInt(costTime),
      });
    } catch (err) {
      console.error("Failed to save operation log:", err);
    }
  }

  private getModuleTitle(controllerName: string): string {
    if (controllerName.includes("Menu")) return "菜单管理";
    if (controllerName.includes("Role")) return "角色管理";
    if (controllerName.includes("User")) return "用户管理";
    if (controllerName.includes("Dept")) return "部门管理";
    if (controllerName.includes("Post")) return "岗位管理";
    if (controllerName.includes("Dict")) return "字典管理";
    if (controllerName.includes("Config")) return "配置管理";
    if (controllerName.includes("Job")) return "定时任务";
    if (controllerName.includes("Tenant")) return "租户管理";
    if (controllerName.includes("FileConfig")) return "存储源管理";
    if (controllerName.includes("FileGroup")) return "文件分组";
    if (controllerName.includes("File")) return "文件管理";
    if (controllerName.includes("Notice")) return "通知公告";
    if (controllerName.includes("Chat")) return "即时通讯";
    if (controllerName.includes("Auth")) return "认证授权";
    return "系统操作";
  }

  private getBusinessType(method: string): number {
    switch (method) {
      case "POST":
        return 1; // 1-新增
      case "PUT":
      case "PATCH":
        return 2; // 2-修改
      case "DELETE":
        return 3; // 3-删除
      default:
        return 0; // 0-其它
    }
  }

  private safeStringify(obj: any): string {
    if (!obj) return "";
    try {
      const clone = { ...obj };
      // 避免序列化密码等敏感数据
      if (clone.password) clone.password = "******";
      if (clone.oldPassword) clone.oldPassword = "******";
      if (clone.newPassword) clone.newPassword = "******";
      if (clone.secretKey) clone.secretKey = "******";
      if (clone.accessKey) clone.accessKey = "******";
      if (clone.privateKey) clone.privateKey = "******";
      return JSON.stringify(clone);
    } catch {
      return "";
    }
  }
}
