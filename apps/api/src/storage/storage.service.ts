import { Injectable, Logger, OnModuleInit } from "@nestjs/common";
import {
  CreateBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  PutBucketPolicyCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "node:crypto";
import { extname } from "node:path";
import { PrismaService } from "../prisma/prisma.service";

/**
 * 上传文件的最小结构（与 multer 的 File 兼容，仅声明用到的字段）。
 */
export interface MulterFile {
  originalname: string;
  mimetype: string;
  buffer: Buffer;
}

/** 运行时存储配置（来源：SysFileConfig 表 master=1 记录，或 .env 兜底） */
interface StorageConfig {
  endpoint: string;
  region: string;
  accessKey: string;
  secretKey: string;
  bucket: string;
  publicUrl: string;
  publicRead: boolean;
  source: "db" | "env";
}

/**
 * 全局对象存储封装（RustFS / 任意 S3 兼容服务）。
 * 优先从 SysFileConfig 表读取 master 配置；无 DB 记录时回退到 .env 环境变量。
 * 配置变更后调用 reload() 热加载（切换 S3Client）。
 */
@Injectable()
export class StorageService implements OnModuleInit {
  private readonly logger = new Logger(StorageService.name);
  private client!: S3Client;
  private config!: StorageConfig;

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    await this.loadConfig();
    await this.ensureBucket();
    if (this.config.publicRead) {
      await this.ensurePublicReadPolicy();
    }
  }

  /** 从 DB (master=1) 加载配置，无记录则回退 .env。 */
  private async loadConfig() {
    const dbConfig = await this.loadFromDb();
    if (dbConfig) {
      this.config = dbConfig;
      this.logger.log(
        `Storage config loaded from DB (master): ${dbConfig.endpoint} / ${dbConfig.bucket}`,
      );
    } else {
      this.config = this.loadFromEnv();
      this.logger.log(
        `Storage config loaded from env (no DB master): ${this.config.endpoint} / ${this.config.bucket}`,
      );
    }
    this.rebuildClient();
  }

  /** 查询 SysFileConfig 表中 master=1 的记录（raw query 绕过租户拦截器）。 */
  private async loadFromDb(): Promise<StorageConfig | null> {
    try {
      const rows = await this.prisma.$queryRaw`
        SELECT * FROM "file"."SysFileConfig"
        WHERE master = 1 AND status = 1
        ORDER BY id ASC LIMIT 1
      `;
      const row = (rows as any[])[0];
      if (!row) return null;
      return {
        endpoint: row.endpoint || "",
        region: row.region || "us-east-1",
        accessKey: row.accessKey || "",
        secretKey: row.secretKey || "",
        bucket: row.bucketName || "nextjs-admin",
        publicUrl: (row.domain || row.endpoint || "").replace(/\/$/, ""),
        publicRead: true,
        source: "db",
      };
    } catch {
      return null;
    }
  }

  /** 从 .env 环境变量读取（兜底）。 */
  private loadFromEnv(): StorageConfig {
    return {
      endpoint: process.env.S3_ENDPOINT || "",
      region: process.env.S3_REGION || "us-east-1",
      accessKey: process.env.S3_ACCESS_KEY || "",
      secretKey: process.env.S3_SECRET_KEY || "",
      bucket: process.env.S3_BUCKET || "nextjs-admin",
      publicUrl: (
        process.env.S3_PUBLIC_URL ||
        process.env.S3_ENDPOINT ||
        ""
      ).replace(/\/$/, ""),
      publicRead: (process.env.S3_PUBLIC_READ ?? "true") !== "false",
      source: "env",
    };
  }

  /** 根据当前 config 重建 S3Client。 */
  private rebuildClient() {
    this.client = new S3Client({
      endpoint: this.config.endpoint,
      region: this.config.region,
      forcePathStyle: true,
      credentials: {
        accessKeyId: this.config.accessKey,
        secretAccessKey: this.config.secretKey,
      },
    });
  }

  /** 热加载：DB 配置变更后调用，重新读取并重建 client。 */
  async reload() {
    this.logger.log("Reloading storage config from DB...");
    await this.loadConfig();
  }

  /** 获取当前存储配置来源（供诊断用）。 */
  getConfigSource(): string {
    return this.config.source;
  }

  /** 确保 bucket 存在（不存在则创建）。 */
  private async ensureBucket() {
    try {
      await this.client.send(new HeadBucketCommand({ Bucket: this.config.bucket }));
      this.logger.log(`S3 bucket ready: ${this.config.bucket}`);
      return;
    } catch {
      // bucket missing or not reachable yet — try to create it below
    }
    try {
      await this.client.send(
        new CreateBucketCommand({ Bucket: this.config.bucket }),
      );
      this.logger.log(`S3 bucket created: ${this.config.bucket}`);
    } catch (err) {
      const e = err as { name?: string; message?: string };
      if (
        e.name === "BucketAlreadyOwnedByYou" ||
        e.name === "BucketAlreadyExists"
      ) {
        this.logger.log(`S3 bucket ready: ${this.config.bucket}`);
      } else {
        this.logger.error(`S3 bucket init failed: ${e.message}`);
      }
    }
  }

  /** 给 bucket 设置「匿名只读」策略。 */
  private async ensurePublicReadPolicy() {
    const policy = JSON.stringify({
      Version: "2012-10-17",
      Statement: [
        {
          Sid: "PublicReadGetObject",
          Effect: "Allow",
          Principal: { AWS: ["*"] },
          Action: ["s3:GetObject"],
          Resource: [`arn:aws:s3:::${this.config.bucket}/*`],
        },
      ],
    });
    try {
      await this.client.send(
        new PutBucketPolicyCommand({
          Bucket: this.config.bucket,
          Policy: policy,
        }),
      );
      this.logger.log(`S3 public-read policy applied: ${this.config.bucket}`);
    } catch (err) {
      this.logger.warn(
        `Failed to set public-read policy on ${this.config.bucket}: ${(err as Error).message}`,
      );
    }
  }

  getClient(): S3Client {
    return this.client;
  }

  /** 健康检查用：探测 bucket 是否可达。 */
  async headBucket(): Promise<void> {
    await this.client.send(
      new HeadBucketCommand({ Bucket: this.config.bucket }),
    );
  }

  buildUrl(key: string): string {
    return `${this.config.publicUrl}/${this.config.bucket}/${key}`;
  }

  async upload(
    key: string,
    body: Buffer | Uint8Array,
    contentType?: string,
  ): Promise<{ key: string; url: string }> {
    await this.client.send(
      new PutObjectCommand({
        Bucket: this.config.bucket,
        Key: key,
        Body: body,
        ContentType: contentType,
      }),
    );
    return { key, url: this.buildUrl(key) };
  }

  async uploadFile(
    file: MulterFile,
    prefix = "uploads",
  ): Promise<{ key: string; url: string }> {
    const ext = extname(file.originalname || "");
    const key = `${prefix}/${randomUUID()}${ext}`;
    return this.upload(key, file.buffer, file.mimetype);
  }

  async delete(key: string): Promise<void> {
    await this.client.send(
      new DeleteObjectCommand({ Bucket: this.config.bucket, Key: key }),
    );
  }

  async getPresignedUrl(key: string, expiresIn = 3600): Promise<string> {
    return getSignedUrl(
      this.client,
      new GetObjectCommand({ Bucket: this.config.bucket, Key: key }),
      { expiresIn },
    );
  }

  async getObjectBuffer(key: string): Promise<Buffer> {
    const response = await this.client.send(
      new GetObjectCommand({ Bucket: this.config.bucket, Key: key }),
    );
    if (!response.Body) {
      throw new Error("Empty body from S3 object");
    }
    const stream = response.Body as any;
    return new Promise<Buffer>((resolve, reject) => {
      const chunks: any[] = [];
      stream.on("data", (chunk: any) => chunks.push(chunk));
      stream.on("error", (err: any) => reject(err));
      stream.on("end", () => resolve(Buffer.concat(chunks)));
    });
  }
}
