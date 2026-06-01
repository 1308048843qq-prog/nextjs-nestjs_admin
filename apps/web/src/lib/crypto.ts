import { cryptoApi } from "@/api/auth"

let clientKeyPair: { publicKey: string; privateKey: string } | null = null
let aesKey: string | null = null

async function generateClientKeyPair(): Promise<{
  publicKey: string
  privateKey: string
}> {
  if (clientKeyPair) return clientKeyPair
  const { default: JSEncrypt } = await import("jsencrypt")
  const crypt = new JSEncrypt({ default_key_size: 2048 })
  crypt.getKey()
  const publicKey = crypt.getPublicKeyB64()
  const privateKey = crypt.getPrivateKeyB64()
  clientKeyPair = { publicKey, privateKey }
  return clientKeyPair
}

async function exchangeAesKey(): Promise<string> {
  if (aesKey) return aesKey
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
}

export function resetCryptoSession(): void {
  clientKeyPair = null
  aesKey = null
}

export async function getAesKey(): Promise<string | null> {
  try {
    const cfg = (await cryptoApi.config()) as {
      enabled?: boolean
    }
    if (!cfg?.enabled) return null
    return await exchangeAesKey()
  } catch {
    return null
  }
}

export async function decryptAesResponse(encoded: string): Promise<string> {
  const key = await getAesKey()
  if (!key) return encoded
  const dotIndex = encoded.indexOf(".")
  if (dotIndex === -1) return encoded
  const ivBase64 = encoded.substring(0, dotIndex)
  const combinedBase64 = encoded.substring(dotIndex + 1)
  const iv = Uint8Array.from(atob(ivBase64), (c) => c.charCodeAt(0))
  const combined = Uint8Array.from(atob(combinedBase64), (c) =>
    c.charCodeAt(0),
  )
  const ciphertext = combined.slice(0, combined.length - 16)
  const authTag = combined.slice(combined.length - 16)
  const keyBytes = Uint8Array.from(atob(key), (c) => c.charCodeAt(0))
  const cryptoKey = await crypto.subtle.importKey(
    "raw",
    keyBytes,
    { name: "AES-GCM" },
    false,
    ["decrypt"],
  )
  const decrypted = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv, tagLength: 128 },
    cryptoKey,
    new Uint8Array([...ciphertext, ...authTag]),
  )
  return new TextDecoder().decode(decrypted)
}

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
