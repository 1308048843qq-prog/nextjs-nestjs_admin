"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { RefreshCw } from "lucide-react";
import Link from "next/link";
import { authApi } from "@/api/auth";
import { encryptPassword } from "@/lib/crypto";
import { useSystemConfigStore } from "@/stores/system-config-store";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from "@/components/ui/tooltip";

export function SignUpForm() {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const registerCfg = useSystemConfigStore((s) => s.config.register);
  const [loading, setLoading] = useState(false);
  const [captcha, setCaptcha] = useState<{ key: string; svg: string } | null>(
    null
  );
  const [captchaCode, setCaptchaCode] = useState("");
  const [email, setEmail] = useState("");
  const [emailCode, setEmailCode] = useState("");
  const [sendingCode, setSendingCode] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [phone, setPhone] = useState("");
  const [smsCode, setSmsCode] = useState("");
  const [sendingSms, setSendingSms] = useState(false);
  const [smsCooldown, setSmsCooldown] = useState(0);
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

  const enabled = !!registerCfg?.enabled;
  const showEmail = !!registerCfg?.verifyEmail;
  const showPhone = !!registerCfg?.verifyPhone;

  const loadCaptcha = useCallback(async () => {
    try {
      const res = (await authApi.captcha()) as { key: string; svg: string };
      setCaptcha(res);
      setCaptchaCode("");
    } catch {
      setCaptcha(null);
    }
  }, []);

  useEffect(() => {
    if (enabled) loadCaptcha();
  }, [enabled, loadCaptcha]);

  // 发送邮箱验证码后进入 60 秒冷却，避免频繁请求。
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(
      () => setCooldown((c) => (c <= 1 ? 0 : c - 1)),
      1000
    );
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleSendCode = async () => {
    if (!email.trim()) {
      toast.error(t("auth.enterEmail"));
      return;
    }
    try {
      setSendingCode(true);
      await authApi.emailCode(email.trim(), "register");
      toast.success(t("auth.codeSent"));
      setCooldown(60);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error?.response?.data?.message || t("auth.codeSendFail"));
    } finally {
      setSendingCode(false);
    }
  };

  // 手机验证码冷却（与邮箱独立）。
  useEffect(() => {
    if (smsCooldown <= 0) return;
    const timer = setInterval(
      () => setSmsCooldown((c) => (c <= 1 ? 0 : c - 1)),
      1000
    );
    return () => clearInterval(timer);
  }, [smsCooldown]);

  const handleSendSms = async () => {
    if (!phone.trim()) {
      toast.error(t("auth.enterPhone"));
      return;
    }
    try {
      setSendingSms(true);
      await authApi.smsCode(phone.trim(), "register");
      toast.success(t("auth.codeSent"));
      setSmsCooldown(60);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error?.response?.data?.message || t("auth.codeSendFail"));
    } finally {
      setSendingSms(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const username = (formData.get("username") as string)?.trim();
    const password = formData.get("password") as string;
    const confirm = formData.get("confirm") as string;
    const nickname = (formData.get("nickname") as string)?.trim() || undefined;
    const tenantCode = (formData.get("tenantCode") as string)?.trim() || undefined;

    if (password !== confirm) {
      toast.error(t("auth.passwordMismatch"));
      return;
    }
    if (!captchaCode.trim()) {
      toast.error(t("auth.enterCaptcha"));
      return;
    }
    if (showEmail && !emailCode.trim()) {
      toast.error(t("auth.enterEmailCode"));
      return;
    }
    if (showPhone && !smsCode.trim()) {
      toast.error(t("auth.enterSmsCode"));
      return;
    }

    setLoading(true);
    try {
      const finalPassword = await encryptPassword(password);
      const res = (await authApi.register({
        username,
        password: finalPassword,
        nickname,
        email: showEmail ? email.trim() || undefined : undefined,
        phone: showPhone ? phone.trim() || undefined : undefined,
        emailCode: showEmail ? emailCode.trim() : undefined,
        smsCode: showPhone ? smsCode.trim() : undefined,
        captchaKey: captcha?.key ?? "",
        captchaCode,
        tenantCode,
      })) as { message?: string };
      toast.success(res?.message || t("auth.registerSuccess"));
      router.push("/sign-in");
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error?.response?.data?.message || t("auth.registerFail"));
      loadCaptcha();
    } finally {
      setLoading(false);
    }
  };

  if (!enabled) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{t("auth.signUp")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-muted-foreground text-sm">
            {t("auth.registerClosed")}
          </p>
          <div className="text-center text-sm">
            <Link href="/sign-in" className="text-primary hover:underline">
              {t("auth.loginNow")}
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <TooltipProvider>
      <Card>
        <CardHeader>
          <CardTitle>{t("auth.signUp")}</CardTitle>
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
              <Input id="username" name="username" placeholder={t("auth.enterUsername")} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="nickname">{t("auth.nickname")}</Label>
              <Input id="nickname" name="nickname" placeholder={t("auth.enterNickname")} />
            </div>
            {showEmail ? (
              <>
                <div className="space-y-2">
                  <Label htmlFor="email">{t("auth.email")}</Label>
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t("auth.enterEmail")}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="emailCode">{t("auth.emailCode")}</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="emailCode"
                      value={emailCode}
                      onChange={(e) => setEmailCode(e.target.value)}
                      placeholder={t("auth.enterEmailCode")}
                      autoComplete="off"
                      className="flex-1"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleSendCode}
                      disabled={sendingCode || cooldown > 0}
                      className="w-[120px] shrink-0"
                    >
                      {cooldown > 0
                        ? `${cooldown}s`
                        : sendingCode
                          ? t("auth.sending")
                          : t("auth.sendCode")}
                    </Button>
                  </div>
                </div>
              </>
            ) : null}
            {showPhone ? (
              <>
                <div className="space-y-2">
                  <Label htmlFor="phone">{t("auth.phone")}</Label>
                  <Input
                    id="phone"
                    name="phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={t("auth.enterPhone")}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="smsCode">{t("auth.smsCode")}</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="smsCode"
                      value={smsCode}
                      onChange={(e) => setSmsCode(e.target.value)}
                      placeholder={t("auth.enterSmsCode")}
                      autoComplete="off"
                      className="flex-1"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleSendSms}
                      disabled={sendingSms || smsCooldown > 0}
                      className="w-[120px] shrink-0"
                    >
                      {smsCooldown > 0
                        ? `${smsCooldown}s`
                        : sendingSms
                          ? t("auth.sending")
                          : t("auth.sendCode")}
                    </Button>
                  </div>
                </div>
              </>
            ) : null}
            <div className="space-y-2">
              <Label htmlFor="password">{t("auth.password")}</Label>
              <Input id="password" name="password" type="password" placeholder={t("auth.enterPassword")} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm">{t("auth.confirmPassword")}</Label>
              <Input id="confirm" name="confirm" type="password" placeholder={t("auth.againEnterPassword")} required />
            </div>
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
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? t("auth.creatingAccount") : t("auth.signUp")}
            </Button>
            <div className="text-center text-sm">
              {t("auth.alreadyHaveAccount")}{" "}
              <Link href="/sign-in" className="text-primary hover:underline">
                {t("auth.loginNow")}
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </TooltipProvider>
  )
}
