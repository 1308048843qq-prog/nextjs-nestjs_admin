import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  BadRequestException,
  mixin,
  Type,
} from "@nestjs/common";
import { Observable } from "rxjs";

export function FastifyFileInterceptor(fieldName: string = "file"): Type<NestInterceptor> {
  @Injectable()
  class MixinInterceptor implements NestInterceptor {
    async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<any>> {
      const ctx = context.switchToHttp();
      const req = ctx.getRequest<any>();

      if (!req.isMultipart || !req.isMultipart()) {
        throw new BadRequestException("请求类型必须为 multipart/form-data");
      }

      try {
        const part = await req.file();
        if (!part) {
          throw new BadRequestException(`未检测到上传文件（字段名应为 ${fieldName}）`);
        }

        const buffer = await part.toBuffer();
        const multerFile = {
          originalname: part.filename,
          mimetype: part.mimetype,
          buffer: buffer,
          size: buffer.length,
        };

        // 挂载到 req.file 下，供 @UploadedFile() 消费
        req.file = multerFile;

        // 如果还有其他普通表单字段，顺便解析并合并到 req.body 中，增强兼容性
        if (part.fields) {
          if (!req.body) {
            req.body = {};
          }
          for (const key of Object.keys(part.fields)) {
            const field = part.fields[key];
            if (field && (field as any).type === "field") {
              req.body[key] = (field as any).value;
            }
          }
        }
      } catch (err: any) {
        throw new BadRequestException(err.message || "文件上传解析失败");
      }

      return next.handle();
    }
  }

  return mixin(MixinInterceptor);
}
