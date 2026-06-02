import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
} from "@nestjs/common";
import { FastifyReply, FastifyRequest } from "fastify";

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<FastifyReply>();
    const request = ctx.getRequest<FastifyRequest>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message: string | string[] = "服务器内部错误";

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exResponse = exception.getResponse();
      if (typeof exResponse === "string") {
        message = exResponse;
      } else if (typeof exResponse === "object" && exResponse !== null) {
        const obj = exResponse as Record<string, unknown>;
        // class-validator 返回 message 是数组
        if (Array.isArray(obj["message"])) {
          message = obj["message"] as string[];
        } else if (typeof obj["message"] === "string") {
          message = obj["message"];
        } else if (typeof obj["error"] === "string") {
          message = obj["error"];
        }
      }
    } else if (exception instanceof Error) {
      message = exception.message;
    }

    // 统一响应格式，与 TransformInterceptor 对齐
    response.status(status).send({
      success: false,
      data: null,
      message: Array.isArray(message) ? message.join("; ") : message,
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }
}

