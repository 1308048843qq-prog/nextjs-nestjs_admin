import { cryptoApi } from "@/api/auth"

let clientKeyPair: { publicKey: string; privateKey: string } | null = null
let aesKey: string | null = null
let cryptoConfig: { enabled?: boolean; publicKey?: string } | null = null

let keyPairPromise: Promise<{ publicKey: string; privateKey: string }> | null = null
let exchangePromise: Promise<string> | null = null
let configPromise: Promise<{ enabled?: boolean; publicKey?: string } | null> | null = null

async function getCryptoConfig(): Promise<{ enabled?: boolean; publicKey?: string } | null> {
  if (cryptoConfig) return cryptoConfig
  if (configPromise) return configPromise

  configPromise = (async () => {
    try {
      const cfg = (await cryptoApi.config()) as {
        enabled?: boolean
        publicKey?: string
      }
      cryptoConfig = cfg
      return cfg
    } catch (error) {
      console.error("Failed to fetch crypto config:", error)
      return null
    } finally {
      configPromise = null
    }
  })()

  return configPromise
}

async function generateClientKeyPair(): Promise<{
  publicKey: string
  privateKey: string
}> {
  if (clientKeyPair) return clientKeyPair
  if (keyPairPromise) return keyPairPromise

  keyPairPromise = (async () => {
    try {
      const { default: JSEncrypt } = await import("jsencrypt")
      const crypt = new JSEncrypt({ default_key_size: 2048 as any })
      crypt.getKey()
      const publicKey = crypt.getPublicKeyB64()
      const privateKey = crypt.getPrivateKeyB64()
      clientKeyPair = { publicKey, privateKey }
      return clientKeyPair
    } finally {
      keyPairPromise = null
    }
  })()

  return keyPairPromise
}

async function exchangeAesKey(): Promise<string> {
  if (aesKey) return aesKey
  if (exchangePromise) return exchangePromise

  exchangePromise = (async () => {
    try {
      const { publicKey, privateKey } = await generateClientKeyPair()
      const { encryptedAesKey } = await cryptoApi.exchangeKey(publicKey)
      const { default: JSEncrypt } = await import("jsencrypt")
      const decryptor = new JSEncrypt()
      const pemPrivateKey = `-----BEGIN RSA PRIVATE KEY-----\n${privateKey.replace(/(.{64})/g, "$1\n")}\n-----END RSA PRIVATE KEY-----`
      decryptor.setPrivateKey(pemPrivateKey)
      const decrypted = decryptor.decrypt(encryptedAesKey)
      if (!decrypted) {
        throw new Error("Failed to decrypt AES key with client private key")
      }
      aesKey = decrypted
      return aesKey
    } finally {
      exchangePromise = null
    }
  })()

  return exchangePromise
}

export function resetCryptoSession(): void {
  clientKeyPair = null
  aesKey = null
  cryptoConfig = null
  keyPairPromise = null
  exchangePromise = null
  configPromise = null
}

export async function getAesKey(): Promise<string | null> {
  try {
    const cfg = await getCryptoConfig()
    if (!cfg?.enabled) return null
    return await exchangeAesKey()
  } catch (error) {
    console.error("getAesKey: Failed to retrieve or exchange AES key", error)
    return null
  }
}

export async function decryptAesResponse(encoded: string): Promise<string> {
  try {
    const subtle = typeof window !== "undefined" ? window.crypto?.subtle : undefined
    if (!subtle) {
      throw new Error(
        "浏览器加密通道初始化失败：Web Crypto API (crypto.subtle) 仅能在安全上下文（HTTPS 或 localhost）中运行。若要在本地调试自定义域名，请在浏览器中开启相应安全域豁免。"
      )
    }

    const key = await getAesKey()
    if (!key) {
      console.warn("decryptAesResponse: AES key is empty")
      return encoded
    }
    const dotIndex = encoded.indexOf(".")
    if (dotIndex === -1) {
      console.warn("decryptAesResponse: Invalid ciphertext format (missing dot)")
      return encoded
    }
    const ivBase64 = encoded.substring(0, dotIndex)
    const combinedBase64 = encoded.substring(dotIndex + 1)
    const iv = Uint8Array.from(atob(ivBase64), (c) => c.charCodeAt(0))
    const combined = Uint8Array.from(atob(combinedBase64), (c) =>
      c.charCodeAt(0),
    )
    const ciphertext = combined.slice(0, combined.length - 16)
    const authTag = combined.slice(combined.length - 16)
    const keyBytes = Uint8Array.from(atob(key), (c) => c.charCodeAt(0))
    const cryptoKey = await subtle.importKey(
      "raw",
      keyBytes,
      { name: "AES-GCM" },
      false,
      ["decrypt"],
    )
    const decrypted = await subtle.decrypt(
      { name: "AES-GCM", iv, tagLength: 128 },
      cryptoKey,
      new Uint8Array([...ciphertext, ...authTag]),
    )
    return new TextDecoder().decode(decrypted)
  } catch (error) {
    console.error("decryptAesResponse: Decryption failed", error)
    throw error
  }
}

export async function encryptPassword(password: string): Promise<string> {
  if (!password) return password
  try {
    const cfg = await getCryptoConfig()
    if (cfg?.enabled && cfg.publicKey) {
      const { default: JSEncrypt } = await import("jsencrypt")
      const encryptor = new JSEncrypt()
      const pemPublicKey = `-----BEGIN PUBLIC KEY-----\n${cfg.publicKey.replace(/(.{64})/g, "$1\n")}\n-----END PUBLIC KEY-----`
      encryptor.setPublicKey(pemPublicKey)
      const encrypted = encryptor.encrypt(password)
      if (encrypted) {
        return encrypted
      }
      throw new Error("RSA encryption returned null — key may be invalid")
    }
  } catch (error) {
    console.error("Failed to encrypt password:", error)
    throw new Error("密码加密失败，无法提交明文密码")
  }
  return password
}

