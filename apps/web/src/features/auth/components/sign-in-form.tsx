"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuthStore } from "@/stores/auth-store";
import { useSystemConfigStore } from "@/stores/system-config-store";
import { authApi } from "@/lib/api";
import { encryptPassword } from "@/lib/crypto";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { useTranslation } from "react-i18next";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import dynamic from "next/dynamic";
import { toast } from "sonner";
import { RefreshCw } from "lucide-react";
import Link from "next/link";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from "@/components/ui/tooltip";

const PuzzleCaptcha = dynamic(() => import("./puzzle-captcha"), { ssr: false });

export function SignInForm() {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { auth } = useAuthStore();
  const loginCfg = useSystemConfigStore((s) => s.config.login);
  const registerCfg = useSystemConfigStore((s) => s.config.register);
  const [loading, setLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [captcha, setCaptcha] = useState<{ key: string; svg: string } | null>(
    null
  );
  const [captchaCode, setCaptchaCode] = useState("");
  const [smsPhone, setSmsPhone] = useState("");
  const [countdown, setCountdown] = useState(0);
  const [tenantCode, setTenantCode] = useState("");
  const [isPlatformAdmin, setIsPlatformAdmin] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // 1. 优先从域名 hostname 提取泛解析二级域名 (如 tenant-a.lvh.me)
    const host = window.location.hostname;
    const parts = host.split(".");
    const reservedSubdomains = ["www", "admin", "platform", "api", "localhost", "127.0.0.1"];
    let codeFromDomain = "";

    if (parts.length >= 3) {
      const sub = parts[0].toLowerCase();
      if (!reservedSubdomains.includes(sub)) {
        codeFromDomain = sub;
      }

      // 判定当前是否为超级管理端专属入口 (如 admin.lvh.me 或 platform.saas.local)
      const platformSubdomains = ["admin", "platform"];
      if (platformSubdomains.includes(sub)) {
        setIsPlatformAdmin(true);
      }
    }

    // 2. 仅在开发环境 (development) 下允许从 URL 参数获取 tenantCode 进行本地调试模拟
    let codeFromQuery = "";
    if (process.env.NODE_ENV === "development") {
      codeFromQuery = searchParams.get("tenantCode") || "";
    }

    const finalCode = codeFromDomain || codeFromQuery || "";
    if (finalCode) {
      setTenantCode(finalCode);
    }
  }, [searchParams]);

  const captchaEnabled = !!loginCfg?.captchaEnabled;
  const rememberMeAllowed = !!loginCfg?.rememberMe;

  const loadCaptcha = useCallback(async () => {
    if (loginCfg?.captchaType && loginCfg.captchaType !== "image") return;
    try {
      const res = (await authApi.captcha()) as { key: string; svg: string };
      setCaptcha(res);
      setCaptchaCode("");
    } catch {
      setCaptcha(null);
    }
  }, [loginCfg?.captchaType]);

  useEffect(() => {
    if (captchaEnabled && (!loginCfg?.captchaType || loginCfg.captchaType === "image")) {
      loadCaptcha();
    }
  }, [captchaEnabled, loginCfg?.captchaType, loadCaptcha]);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const handleSendSms = async () => {
    if (!smsPhone.trim()) {
      toast.error(t("auth.errorPhoneEmpty"));
      return;
    }
    // 手机号格式正则预校验
    if (!/^[1][3-9]\d{9}$/.test(smsPhone)) {
      toast.error(t("auth.errorPhoneInvalid"));
      return;
    }
    try {
      await authApi.smsCode(smsPhone, "login");
      toast.success(t("auth.smsSentSuccess"));
      setCountdown(60);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || t("auth.smsSentFail"));
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (captchaEnabled) {
      if (loginCfg?.captchaType === "sms" && !smsPhone.trim()) {
        toast.error(t("auth.errorPhoneEmpty"));
        return;
      }
      if (!captchaCode.trim()) {
        toast.error(
          loginCfg?.captchaType === "slider" ? t("auth.errorCompleteSlider") : t("auth.enterCaptcha")
        );
        return;
      }
    }
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const username = formData.get("username") as string;
    const password = formData.get("password") as string;
    const tenantCode = formData.get("tenantCode") as string;

    try {
      const finalPassword = await encryptPassword(password);

      // 组装验证密钥和验证答案
      const captchaKey = captchaEnabled
        ? loginCfg?.captchaType === "sms"
          ? smsPhone
          : captcha?.key
        : undefined;

      // Login to get JWT token
      const loginRes = await authApi.login({
        username,
        password: finalPassword,
        tenantCode: tenantCode || undefined,
        rememberMe: rememberMeAllowed ? rememberMe : undefined,
        captchaKey,
        captchaCode: captchaEnabled ? captchaCode : undefined,
      });
      const { token, user } = loginRes;

      localStorage.setItem("token", token);
      if (user?.tenantId) {
        localStorage.setItem("tenantId", String(user.tenantId));
      } else {
        localStorage.removeItem("tenantId");
      }

      const infoRes = await authApi.info();
      const { user: fullUser, roles, permissions, menus } = infoRes;

      auth.setAuth({
        user: {
          id: fullUser.id,
          username: fullUser.username,
          nickname: fullUser.nickname,
          email: fullUser.email,
          avatar: fullUser.avatar,
          status: fullUser.status,
          deptId: fullUser.deptId,
          deptName: fullUser.deptName,
          tenantId: fullUser.tenantId,
          createdAt: fullUser.createdAt,
        },
        token,
        menus,
        permissions,
        roles,
      });

      toast.success(t("auth.loginSuccess"));
      const redirect = searchParams.get("redirect") || "/dashboard";
      router.push(redirect);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error?.response?.data?.message || t("auth.loginFail"));
      // 验证码一次性使用，失败后刷新。
      if (captchaEnabled) loadCaptcha();
    } finally {
      setLoading(false);
    }
  };

  return (
    <TooltipProvider>
      <Card>
        <CardHeader>
          <CardTitle>{t("auth.signIn")}</CardTitle>
          <CardDescription>{t("auth.loginDesc")}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className={`space-y-2${tenantCode || isPlatformAdmin ? " hidden" : ""}`}>
              <Label htmlFor="tenantCode">{t("auth.tenantCode")}</Label>
              <Input
                id="tenantCode"
                name="tenantCode"
                value={tenantCode}
                onChange={(e) => setTenantCode(e.target.value)}
                placeholder={t("auth.enterTenantCode")}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="username">{t("auth.username")}</Label>
              <Input
                id="username"
                name="username"
                placeholder="admin"
                defaultValue="admin"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">{t("auth.password")}</Label>
              <Input
                id="password"
                name="password"
                type="password"
                placeholder={t("auth.enterPassword")}
                defaultValue="admin123"
                required
              />
            </div>

            {captchaEnabled ? (
              loginCfg?.captchaType === "slider" ? (
                <div className="space-y-2">
                  <Label>{t("auth.captcha")}</Label>
                  <PuzzleCaptcha
                    onSuccess={(key) => {
                      setCaptcha({ key, svg: "" });
                      setCaptchaCode("verified");
                    }}
                  />
                </div>
              ) : loginCfg?.captchaType === "sms" ? (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="smsPhone">{t("auth.phone")}</Label>
                    <Input
                      id="smsPhone"
                      name="smsPhone"
                      type="tel"
                      placeholder={t("auth.enterPhone")}
                      value={smsPhone}
                      onChange={(e) => setSmsPhone(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="captchaCode">{t("auth.smsCode")}</Label>
                    <div className="flex items-center gap-2">
                      <Input
                        id="captchaCode"
                        name="captchaCode"
                        placeholder={t("auth.enterSmsCode")}
                        value={captchaCode}
                        onChange={(e) => setCaptchaCode(e.target.value)}
                        autoComplete="off"
                        required
                        className="flex-1"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        disabled={countdown > 0}
                        onClick={handleSendSms}
                        className="w-[120px] text-xs h-9 shrink-0"
                      >
                        {countdown > 0
                          ? t("auth.smsCountdown", { seconds: countdown })
                          : t("auth.sendCode")}
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <Label htmlFor="captchaCode">{t("auth.captcha")}</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="captchaCode"
                      name="captchaCode"
                      placeholder={t("auth.enterCaptcha")}
                      value={captchaCode}
                      onChange={(e) => setCaptchaCode(e.target.value)}
                      autoComplete="off"
                      className="flex-1"
                    />
                    <Tooltip>
                      <TooltipTrigger render={<div />}>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={loadCaptcha}
                          className="bg-muted flex h-[50px] w-[150px] items-center justify-center overflow-hidden rounded-md border p-0"
                        >
                          {captcha?.svg ? (
                            <img
                              src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(captcha.svg)}`}
                              alt="captcha"
                              className="h-full w-full"
                            />
                          ) : (
                            <RefreshCw className="text-muted-foreground h-4 w-4" />
                          )}
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>{t("auth.refreshCaptcha")}</TooltipContent>
                    </Tooltip>
                  </div>
                </div>
              )
            ) : null}

            {rememberMeAllowed ? (
              <div className="flex items-center gap-2">
                <Checkbox
                  id="rememberMe"
                  checked={rememberMe}
                  onCheckedChange={(v) => setRememberMe(!!v)}
                />
                <Label htmlFor="rememberMe" className="font-normal">
                  {t("auth.rememberMe")}
                </Label>
              </div>
            ) : null}

            <Button
              type="submit"
              className="w-full"
              disabled={
                loading ||
                (captchaEnabled &&
                  loginCfg?.captchaType === "slider" &&
                  captchaCode !== "verified")
              }
            >
              {loading ? t("auth.loggingIn") : t("auth.signIn")}
            </Button>
            <div className="text-center text-sm flex flex-col gap-2.5">
              <Link
                href="/forgot-password"
                className="text-primary hover:underline"
              >
                {t("auth.forgotPassword")}
              </Link>
              {registerCfg?.enabled ? (
                <div className="text-muted-foreground flex items-center justify-center gap-1.5 mt-1 text-xs">
                  <span>{t("auth.noAccount")}</span>
                  <Link
                    href="/sign-up"
                    className="text-primary hover:underline font-semibold"
                  >
                    {t("auth.signUp")}
                  </Link>
                </div>
              ) : null}
            </div>
          </form>
        </CardContent>
      </Card>
    </TooltipProvider>
  );
}
