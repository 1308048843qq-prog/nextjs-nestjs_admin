import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from "@nestjs/common";
import { Observable } from "rxjs";
import { RequestContext, UserContext } from "../context/request-context";

@Injectable()
export class RequestContextInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const user = request.user; // 已被 JwtStrategy 认证后的 AuthUser

    // 默认空上下文（未认证：如登录接口）
    let tenantId = 0;
    let userId = 0;
    let deptId = 0;
    let dataScope = 5;
    let authorizedDeptIds: number[] = [];
    let isSuperAdmin = false;

    // 1. 如果用户已登录，从 req.user 提取完整的租户和数据权限上下文
    if (user) {
      userId = user.id;
      deptId = user.deptId || 0;
      tenantId = user.tenantId || 0;
      dataScope = user.dataScope || 5;
      authorizedDeptIds = user.authorizedDeptIds || [];
      isSuperAdmin = user.isSuperAdmin === true;
    } else {
      // 2. 如果未登录（如登录接口），尝试从请求 Header x-tenant-id 提取租户
      const tenantHeader = request.headers["x-tenant-id"];
      if (tenantHeader) {
        tenantId = parseInt(tenantHeader as string) || 0;
      }
    }

    const userContext: UserContext = {
      userId,
      deptId,
      tenantId,
      dataScope,
      authorizedDeptIds,
      isSuperAdmin,
    };

    // 将后续的 Controller/Service 执行链包裹在 RequestContext 闭包空间中
    return new Observable((subscriber) => {
      RequestContext.run(userContext, () => {
        next.handle().subscribe({
          next: (val) => subscriber.next(val),
          error: (err) => subscriber.error(err),
          complete: () => subscriber.complete(),
        });
      });
    });
  }
}
