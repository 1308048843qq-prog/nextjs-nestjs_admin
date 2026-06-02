import { NestFactory } from "@nestjs/core";
import { ValidationPipe } from "@nestjs/common";
import { WsAdapter } from "@nestjs/platform-ws";
import { SwaggerModule, DocumentBuilder } from "@nestjs/swagger";
import { AppModule } from "./app.module";
import { TransformInterceptor } from "./common/interceptors/transform.interceptor";
import { AllExceptionsFilter } from "./common/filters/http-exception.filter";
import {
  NestFastifyApplication,
  FastifyAdapter,
} from "@nestjs/platform-fastify";
import contentParser from "@fastify/multipart";

// 允许 BigInt 被 JSON 序列化：Prisma 的 costTime / fileSize 等 BigInt 字段经
// Express res.json (JSON.stringify) 输出时不再抛 "Do not know how to serialize a BigInt"。
// 真实业务量级(毫秒耗时、字节级文件大小)均在 2^53 安全整数范围内，转 Number 不丢精度。
(BigInt.prototype as any).toJSON = function () {
  return Number(this);
};

async function bootstrap() {
  // 强制要求 JWT 密钥，拒绝回退 to 公开默认值（否则令牌可被任意伪造）
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET 环境变量未配置，拒绝以不安全的默认密钥启动");
  }

  const app = await NestFactory.create<NestFastifyApplication>(
    AppModule,
    new FastifyAdapter()
  );

  // 注册 @fastify/multipart 插件以支持文件上传
  await app.register(contentParser);

  // WebSocket 适配器：聊天网关 (@WebSocketGateway) 基于 ws，需显式注册
  app.useWebSocketAdapter(new WsAdapter(app));

  // Global prefix
  app.setGlobalPrefix("api", {
    exclude: ["health"],
  });

  // CORS
  app.enableCors({
    origin: process.env.CORS_ORIGIN || "http://localhost:3000",
    credentials: true,
  });

  // Global exception filter — 统一错误响应格式
  app.useGlobalFilters(new AllExceptionsFilter());

  // Validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  // Transform response
  app.useGlobalInterceptors(new TransformInterceptor());

  // Swagger
  const config = new DocumentBuilder()
    .setTitle("Next.js Admin API")
    .setDescription("Backend-driven routing admin API")
    .setVersion("1.0")
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup("api/docs", app, document);

  const port = process.env.PORT || 4000;
  await app.listen(port, "0.0.0.0");
  console.log(`API running on http://localhost:${port}`);
  console.log(`Swagger docs at http://localhost:${port}/api/docs`);
}

bootstrap();
