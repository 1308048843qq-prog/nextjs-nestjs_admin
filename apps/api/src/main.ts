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
import * as fs from "fs";
import * as path from "path";

// 允许 BigInt 被 JSON 序列化：Prisma 的 costTime / fileSize 等 BigInt 字段经
// Express res.json (JSON.stringify) 输出时不再抛 "Do not know how to serialize a BigInt"。
// 真实业务量级(毫秒耗时、字节级文件大小)均在 2^53 安全整数范围内，转 Number 不丢精度。
(BigInt.prototype as any).toJSON = function () {
  return Number(this);
};

// 辅助函数：根据点路径获取 nested 字典值，如 "system.post.moveLevel"，仅允许返回 string
function getNestedValue(obj: any, pathStr: string): string | null {
  if (!obj || typeof obj !== "object") return null;

  // 1. 优先尝试直接命中有句点的扁平 Key 映射
  if (obj[pathStr] !== undefined) {
    const val = obj[pathStr];
    return typeof val === "string" ? val : null;
  }

  // 2. 尝试进行点路径嵌套深度查询
  if (!pathStr || typeof pathStr !== "string" || !pathStr.includes(".")) {
    const val = obj?.[pathStr];
    return typeof val === "string" ? val : null;
  }

  const parts = pathStr.split(".");
  let current = obj;

  for (const part of parts) {
    if (current && typeof current === "object" && current[part] !== undefined) {
      current = current[part];
    } else {
      return null;
    }
  }

  return typeof current === "string" ? current : null;
}

// 递归翻译 Swagger Spec 核心控制器
function translateSwaggerDoc(doc: any, locale: any) {
  const translated = JSON.parse(JSON.stringify(doc));

  function traverse(obj: any) {
    if (!obj || typeof obj !== "object") return;

    for (const key in obj) {
      if (typeof obj[key] === "object") {
        traverse(obj[key]);
      } else if (typeof obj[key] === "string") {
        // 🚨 核心安全防线 1：仅允许翻译 API 规范的描述字段，防止对元数据、操作 ID、路径和引用造成灾难性翻译破坏
        if (key === "summary" || key === "description") {
          const val = getNestedValue(locale, obj[key]);
          // 🚨 核心安全防线 2：查询结果必须为 string 类型，绝对过滤任何中间级嵌套对象，从源头杜绝 JSON 串套泄露
          if (val && typeof val === "string") {
            obj[key] = val;
          }
        }
      }
    }
  }

  traverse(translated);
  return translated;
}

// 加载后端专属 Swagger locales JSON
function loadSwaggerLocales() {
  const possiblePaths = [
    // 1. 开发环境：相对 process.cwd() (假设在 apps/api 目录下运行)
    path.join(process.cwd(), "src/common/i18n/swagger"),
    // 2. 开发环境：相对 process.cwd() (假设在 monorepo 根目录下运行)
    path.join(process.cwd(), "apps/api/src/common/i18n/swagger"),
    // 3. 生产打包环境：相对 __dirname (main.js 在 dist 目录下，nest-cli.json 已配置 assets 自动拷贝)
    path.join(__dirname, "common/i18n/swagger"),
    // 4. 备用兼容路径
    path.join(__dirname, "../src/common/i18n/swagger"),
  ];
  
  let localesDir = "";
  for (const p of possiblePaths) {
    if (fs.existsSync(p) && fs.existsSync(path.join(p, "zh.json"))) {
      localesDir = p;
      break;
    }
  }
  
  if (!localesDir) {
    console.warn("[Swagger i18n] 找不到后端 Swagger 语言包目录，将不进行翻译");
    return { zh: {}, en: {} };
  }
  
  try {
    const zh = JSON.parse(fs.readFileSync(path.join(localesDir, "zh.json"), "utf-8"));
    const en = JSON.parse(fs.readFileSync(path.join(localesDir, "en.json"), "utf-8"));
    console.log(`[Swagger i18n] 成功加载 Swagger 语言包，路径: ${localesDir}`);
    return { zh, en };
  } catch (err) {
    console.error("[Swagger i18n] 加载 Swagger 语言包失败: ", err);
    return { zh: {}, en: {} };
  }
}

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

  // Swagger 基准配置
  const config = new DocumentBuilder()
    .setTitle("Next.js Admin API")
    .setDescription("Backend-driven routing admin API")
    .setVersion("1.0")
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);

  // 注入 i18n 动态翻译并注册双语 Swagger 端点
  const { zh, en } = loadSwaggerLocales();
  const zhDocument = translateSwaggerDoc(document, zh);
  const enDocument = translateSwaggerDoc(document, en);

  SwaggerModule.setup("api/docs", app, zhDocument);      // 中文文档
  SwaggerModule.setup("api/docs-en", app, enDocument);   // 英文文档

  const port = process.env.PORT || 4000;
  await app.listen(port, "0.0.0.0");
  console.log(`API running on http://localhost:${port}`);
  console.log(`Swagger docs at http://localhost:${port}/api/docs (ZH)`);
  console.log(`Swagger docs at http://localhost:${port}/api/docs-en (EN)`);
}

bootstrap();
