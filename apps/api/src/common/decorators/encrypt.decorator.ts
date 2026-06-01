import { SetMetadata } from "@nestjs/common";

export const ENCRYPT_RESPONSE_KEY = "encrypt_response";
export const NO_ENCRYPT_RESPONSE_KEY = "no_encrypt_response";

/**
 * 局部响应加密装饰器
 * 在安全配置为 partial（局部加密）时，只有标记了该装饰器的控制器或方法才会进行响应加密。
 * 在安全配置为 full（全局加密）时，该装饰器默认生效。
 */
export const EncryptResponse = () => SetMetadata(ENCRYPT_RESPONSE_KEY, true);

/**
 * 免密响应装饰器
 * 在安全配置为 full（全局加密）时，标记了该装饰器的控制器或方法将跳过响应加密（如文件流、大报文、健康检查等）。
 */
export const NoEncryptResponse = () => SetMetadata(NO_ENCRYPT_RESPONSE_KEY, true);
