/** 登录策略接口 — 支持密码、短信验证码等多种登录方式 */
export interface LoginStrategy {
  /** 策略名称，用于 loginType 分发 */
  readonly name: string;

  /**
   * 执行认证，返回用户 ID 或抛出 UnauthorizedException
   * @param params 登录参数（username/password、phone/smsCode 等）
   * @param tenantId 租户 ID（可选）
   */
  authenticate(params: Record<string, any>, tenantId?: number | null): Promise<{ userId: number }>;
}
