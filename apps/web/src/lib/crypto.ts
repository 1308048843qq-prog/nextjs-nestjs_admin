import { cryptoApi } from "@/api/auth"

/**
 * 统一密码传输加密方法
 * - 异步获取后端加密配置。如果未启用加密或配置获取失败，则返回原密码
 * - 采用动态加载 jsencrypt，避免在不支持 window/document 的 SSR 阶段报错
 * 
 * @param password 待加密的明文密码
 * @returns 加密后的密文（或失败时返回原密码）
 */
export async function encryptPassword(password: string): Promise<string> {
  if (!password) return password
  try {
    const cfg = (await cryptoApi.config()) as {
      enabled?: boolean
      publicKey?: string
    }
    if (cfg?.enabled && cfg.publicKey) {
      const { default: JSEncrypt } = await import("jsencrypt")
      const encryptor = new JSEncrypt()
      // 将 1 行的公钥按每 64 字符进行分行，格式化为标准 PEM 公钥格式
      const pemPublicKey = `-----BEGIN PUBLIC KEY-----\n${cfg.publicKey.replace(/(.{64})/g, "$1\n")}\n-----END PUBLIC KEY-----`
      encryptor.setPublicKey(pemPublicKey)
      const encrypted = encryptor.encrypt(password)
      if (encrypted) {
        return encrypted
      }
    }
  } catch (error) {
    console.error("Failed to encrypt password:", error)
  }
  return password
}
