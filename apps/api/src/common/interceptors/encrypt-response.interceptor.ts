import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { Observable } from "rxjs";
import { map } from "rxjs/operators";
import { CryptoService } from "../../auth/crypto.service";
import { SystemConfigService } from "../../sys/config/system-config.service";
import {
  ENCRYPT_RESPONSE_KEY,
  NO_ENCRYPT_RESPONSE_KEY,
} from "../decorators/encrypt.decorator";

@Injectable()
export class EncryptResponseInterceptor implements NestInterceptor {
  private readonly logger = new Logger(EncryptResponseInterceptor.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly cryptoService: CryptoService,
    private readonly systemConfig: SystemConfigService,
  ) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<any>> {
    // 1. 白名单硬性兜底过滤：基础密钥交换、认证和未登录的公开配置绝对不进行加密，防止形成解密死锁
    const request = context.switchToHttp().getRequest();
    const url = request?.url || "";

    if (
      url.includes("/api/crypto/") ||
      url.includes("/api/auth/") ||
      url.includes("/api/sys/config/public")
    ) {
      return next.handle();
    }

    // 2. 获取全局或租户安全配置
    let encryptEnabled = false;
    let encryptScope = "partial"; // 默认局部加密

    try {
      const securityConfig = await this.systemConfig.getSecurity();
      if (securityConfig) {
        encryptEnabled = securityConfig.encryptEnabled === true;
        encryptScope = securityConfig.encryptScope || "partial";
      }
    } catch (e: any) {
      this.logger.warn("未读取到安全配置，跳过加密拦截", e.message);
      return next.handle();
    }

    // 如果未启用加密，直接放行
    if (!encryptEnabled) {
      return next.handle();
    }

    // 2. 检查控制器或处理器上的免密和加密装饰器
    const noEncrypt = this.reflector.getAllAndOverride<boolean>(
      NO_ENCRYPT_RESPONSE_KEY,
      [context.getHandler(), context.getClass()],
    );

    // 如果显式标记了 @NoEncryptResponse()，直接跳过加密
    if (noEncrypt) {
      return next.handle();
    }

    const hasEncryptDecorator = this.reflector.getAllAndOverride<boolean>(
      ENCRYPT_RESPONSE_KEY,
      [context.getHandler(), context.getClass()],
    );

    // 3. 根据范围（Scope）和装饰器决定是否执行响应加密
    let shouldEncrypt = false;
    if (encryptScope === "full") {
      // 全量加密模式下，除非有免密装饰器，否则一律加密
      shouldEncrypt = true;
    } else {
      // 局部加密模式下，只有标记了 @EncryptResponse() 装饰器才加密
      shouldEncrypt = !!hasEncryptDecorator;
    }

    if (!shouldEncrypt) {
      return next.handle();
    }

    return next.handle().pipe(
      map((data) => {
        // 如果数据为空，或者已经是字符串形式的加密结果，则无需重复加密
        if (data === null || data === undefined) {
          return data;
        }

        // 避免对大文件流、Buffer 或特殊的响应格式执行加密
        if (Buffer.isBuffer(data) || typeof data.pipe === "function") {
          return data;
        }

        try {
          // 将数据序列化并使用 AES 密文包装
          const rawString = typeof data === "string" ? data : JSON.stringify(data);
          const encrypted = this.cryptoService.encryptResponse(rawString);
          
          this.logger.debug(`成功对响应数据执行安全加密 (Scope: ${encryptScope})`);
          return encrypted;
        } catch (e: any) {
          this.logger.error("响应加密失败，回退为非加密响应", e.stack);
          return data;
        }
      }),
    );
  }
}
