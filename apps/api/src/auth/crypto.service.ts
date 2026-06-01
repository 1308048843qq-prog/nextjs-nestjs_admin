import { Injectable, OnModuleInit, Logger, BadRequestException } from "@nestjs/common";
import { SystemConfigService } from "../sys/config/system-config.service";
import { ConfigService } from "../sys/config/config.service";
import { GROUP } from "../sys/config/config.defaults";
import type { SecurityConfigValues } from "../sys/config/config.types";
import * as crypto from "node:crypto";

@Injectable()
export class CryptoService implements OnModuleInit {
  private readonly logger = new Logger(CryptoService.name);

  private publicKeyMem: string;
  private privateKeyMem: string;
  private aesKeyMem: Buffer;
  private encryptedAesKeyMem: string; // RSA加密后的AES密钥

  constructor(
    private readonly systemConfig: SystemConfigService,
    private readonly configService: ConfigService,
  ) {}

  onModuleInit() {
    this.generateKeyPairMem();
    this.generateAesKeyMem();
  }

  // 内存中生成 RSA 2048位密钥对，防止数据库未配置时系统抛空异常
  private generateKeyPairMem() {
    try {
      const { publicKey, privateKey } = crypto.generateKeyPairSync("rsa", {
        modulusLength: 2048,
        publicKeyEncoding: {
          type: "spki",
          format: "pem",
        },
        privateKeyEncoding: {
          type: "pkcs8",
          format: "pem",
        },
      });
      // 提取纯 Base64 部分主体，去 PEM 头尾及换行
      this.publicKeyMem = this.cleanPem(publicKey);
      this.privateKeyMem = this.cleanPem(privateKey);
      this.logger.log("RSA内存备用密钥对生成成功");
    } catch (e: any) {
      this.logger.error("RSA内存备用密钥对生成失败", e.message);
    }
  }

  // 内存中随机生成 AES-256 密钥，并用服务端自身公钥 RSA 加密后存储
  private generateAesKeyMem() {
    try {
      this.aesKeyMem = crypto.randomBytes(32); // 256 位
      this.encryptedAesKeyMem = this.rsaEncryptWithPublicKey(
        this.aesKeyMem.toString("base64"),
        this.formatPublicKeyPem(this.publicKeyMem),
      );
      this.logger.log("AES内存响应密钥生成成功（已RSA加密）");
    } catch (e: any) {
      this.logger.error("AES内存响应密钥生成失败", e.message);
    }
  }

  private cleanPem(pem: string): string {
    return pem
      .replace(/-----BEGIN[A-Z ]+-----/g, "")
      .replace(/-----END[A-Z ]+-----/g, "")
      .replace(/\r?\n/g, "")
      .trim();
  }

  private formatPrivateKeyPem(rawBase64: string): string {
    // 补齐 PKCS#8 PEM 格式头尾以供 node-crypto 解析
    return `-----BEGIN PRIVATE KEY-----\n${rawBase64.replace(/(.{64})/g, "$1\n")}\n-----END PRIVATE KEY-----`;
  }

  private formatPublicKeyPem(rawBase64: string): string {
    return `-----BEGIN PUBLIC KEY-----\n${rawBase64.replace(/(.{64})/g, "$1\n")}\n-----END PUBLIC KEY-----`;
  }

  // 从共享配置帮助类读取安全配置（命中双层缓存；含默认值合并）
  private async getSecurityConfig(): Promise<SecurityConfigValues | null> {
    try {
      return await this.systemConfig.getSecurity();
    } catch (e: any) {
      this.logger.warn("未读取到安全配置，将使用内存备用机制", e.message);
      return null;
    }
  }

  // 是否启用加密（读取安全配置的 encryptEnabled 参数）
  async isEnabled(): Promise<boolean> {
    const config = await this.getSecurityConfig();
    return config?.encryptEnabled === true;
  }

  // 获取公钥（优先从配置中加载，无则使用内存中自动生成的）
  async getPublicKey(): Promise<string> {
    const config = await this.getSecurityConfig();
    if (config && config.encryptPublicKey) {
      return config.encryptPublicKey;
    }
    return this.publicKeyMem;
  }

  // 获取当前 AES 密钥（已用服务端公钥 RSA 加密）
  getEncryptedAesKey(): string {
    return this.encryptedAesKeyMem;
  }

  // 使用客户端提供的 RSA 公钥加密 AES 密钥，供安全密钥交换
  async encryptAesKeyForClient(clientPublicKey: string): Promise<string> {
    const pem = this.formatPublicKeyPem(clientPublicKey);
    return this.rsaEncryptWithPublicKey(this.aesKeyMem.toString("base64"), pem);
  }

  // RSA 公钥加密通用方法
  private rsaEncryptWithPublicKey(data: string, publicKeyPem: string): string {
    const buffer = Buffer.from(data, "utf8");
    const encrypted = crypto.publicEncrypt(
      {
        key: publicKeyPem,
        padding: crypto.constants.RSA_PKCS1_PADDING,
      },
      buffer,
    );
    return encrypted.toString("base64");
  }

  // RSA 解密数据：使用私钥解密请求数据
  async decrypt(encryptedData: string): Promise<string> {
    if (!encryptedData) return "";
    const config = await this.getSecurityConfig();
    
    // 如果配置里存在私钥，优先使用；无则使用内存备用的私钥
    const privateKeyBase64 = config && config.encryptPrivateKey ? config.encryptPrivateKey : this.privateKeyMem;
    const privateKeyPem = this.formatPrivateKeyPem(privateKeyBase64);

    try {
      const buffer = Buffer.from(encryptedData, "base64");
      const decrypted = crypto.privateDecrypt(
        {
          key: privateKeyPem,
          padding: crypto.constants.RSA_PKCS1_PADDING, // 对齐 Java 端的 PKCS#1 padding
        },
        buffer,
      );
      return decrypted.toString("utf8");
    } catch (e: any) {
      this.logger.error("RSA解密数据失败", e.message);
      throw new BadRequestException("密文解析失败，请检查密钥与密文合法性");
    }
  }

  // RSA 加密数据
  async encrypt(data: string): Promise<string> {
    if (!data) return "";
    const publicKeyBase64 = await this.getPublicKey();
    const publicKeyPem = this.formatPublicKeyPem(publicKeyBase64);
    try {
      return this.rsaEncryptWithPublicKey(data, publicKeyPem);
    } catch (e: any) {
      this.logger.error("RSA加密数据失败", e.message);
      throw new BadRequestException("数据加密失败");
    }
  }

  // AES-256-GCM 加密响应报文：
  // 按照 Java 规范：格式为 Base64(IV) + "." + Base64(Ciphertext + 16字节Tag)
  encryptResponse(data: string): string {
    if (!data) return "";
    try {
      const iv = crypto.randomBytes(12); // GCM 标准 12 字节 IV
      const cipher = crypto.createCipheriv("aes-256-gcm", this.aesKeyMem, iv);
      
      let encrypted = cipher.update(data, "utf8", "base64");
      encrypted += cipher.final("base64");

      const authTag = cipher.getAuthTag(); // 获取 16 字节验证 tag

      // 将加密密文 Buffer 和 验证 tag 拼接
      const ciphertextBuffer = Buffer.from(encrypted, "base64");
      const combinedBuffer = Buffer.concat([ciphertextBuffer, authTag]);

      return iv.toString("base64") + "." + combinedBuffer.toString("base64");
    } catch (e: any) {
      this.logger.error("AES响应加密失败", e.message);
      throw new BadRequestException("响应加密失败");
    }
  }

  // 刷新密钥对
  refreshKeyPair() {
    this.generateKeyPairMem();
    this.generateAesKeyMem();
    this.logger.log("密钥对与响应密钥已手动刷新");
  }

  /**
   * 重新生成 RSA 密钥对并持久化到 security 配置组（触发缓存失效）。
   * 公私钥写入数据库后，重启与多实例均沿用同一对密钥；返回新公钥供前端展示。
   */
  async regenerateAndPersist(): Promise<{ publicKey: string }> {
    this.generateKeyPairMem();
    this.generateAesKeyMem();

    const current = await this.systemConfig.getSecurity();
    const merged = {
      ...current,
      encryptPublicKey: this.publicKeyMem,
      encryptPrivateKey: this.privateKeyMem,
    };
    await this.configService.updateByCode(
      GROUP.SECURITY,
      merged as unknown as Record<string, unknown>,
    );
    this.logger.log("RSA 密钥对已重新生成并持久化到安全配置组");
    return { publicKey: this.publicKeyMem };
  }
}
