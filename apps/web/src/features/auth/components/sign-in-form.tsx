"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuthStore } from "@/stores/auth-store";
import { useSystemConfigStore } from "@/stores/system-config-store";
import { api } from "@/lib/api";
import { authApi, cryptoApi } from "@/api/auth";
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
import { toast } from "sonner";
import { RefreshCw } from "lucide-react";
import Link from "next/link";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
  TooltipProvider,
} from "@/components/ui/tooltip";

export function SignInForm() {
  const { t } = useTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { auth } = useAuthStore();
  const loginCfg = useSystemConfigStore((s) => s.config.login);
  const [loading, setLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [captcha, setCaptcha] = useState<{ key: string; svg: string } | null>(
    null
  );
  const [captchaCode, setCaptchaCode] = useState("");

  const captchaEnabled = !!loginCfg?.captchaEnabled;
  const rememberMeAllowed = !!loginCfg?.rememberMe;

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
    if (captchaEnabled) loadCaptcha();
  }, [captchaEnabled, loadCaptcha]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (captchaEnabled && !captchaCode.trim()) {
      toast.error(t("auth.enterCaptcha"));
      return;
    }
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const username = formData.get("username") as string;
    const password = formData.get("password") as string;
    const tenantCode = formData.get("tenantCode") as string;

    try {
      let finalPassword = password;
      try {
        const cfg = (await cryptoApi.config()) as {
          enabled?: boolean;
          publicKey?: string;
        };
        if (cfg?.enabled && cfg.publicKey) {
          const { default: JSEncrypt } = await import("jsencrypt");
          const encryptor = new JSEncrypt();
          const pemPublicKey = `-----BEGIN PUBLIC KEY-----\n${cfg.publicKey.replace(/(.{64})/g, "$1\n")}\n-----END PUBLIC KEY-----`;
          encryptor.setPublicKey(pemPublicKey);
          const encrypted = encryptor.encrypt(password);
          if (encrypted) {
            finalPassword = encrypted;
          }
        }
      } catch (cryptoErr) {
        console.error("Failed to encrypt password:", cryptoErr);
      }

      // Login to get JWT token
      const loginRes = await api.post("/api/auth/login", {
        username,
        password: finalPassword,
        tenantCode: tenantCode || undefined,
        rememberMe: rememberMeAllowed ? rememberMe : undefined,
        captchaKey: captchaEnabled ? captcha?.key : undefined,
        captchaCode: captchaEnabled ? captchaCode : undefined,
      });
      const { token, user } = loginRes.data.data;

      localStorage.setItem("token", token);
      if (user?.tenantId) {
        localStorage.setItem("tenantId", String(user.tenantId));
      } else {
        localStorage.removeItem("tenantId");
      }

      const infoRes = await api.get("/api/auth/info", {
        skipErrorHandler: true,
      });
      const { user: fullUser, roles, permissions, menus } = infoRes.data.data;

      auth.setAuth({
        user: {
          id: fullUser.id,
          username: fullUser.username,
          nickname: fullUser.nickname,
          display_name: fullUser.nickname || fullUser.username,
          email: fullUser.email,
          avatar: fullUser.avatar,
          role: roles.includes("super_admin") ? 100 : 1,
          status: fullUser.status,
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
            <div className="space-y-2">
              <Label htmlFor="tenantCode">{t("auth.tenantCode", "租户编码")}</Label>
              <Input
                id="tenantCode"
                name="tenantCode"
                placeholder={t("auth.enterTenantCode", "请输入租户编码（系统默认可不填）")}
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
                    <TooltipTrigger>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={loadCaptcha}
                        className="bg-muted flex h-[50px] w-[150px] items-center justify-center overflow-hidden rounded-md border p-0"
                      >
                        {captcha?.svg ? (
                          // eslint-disable-next-line @next/next/no-img-element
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

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? t("auth.loggingIn") : t("auth.signIn")}
            </Button>
            <div className="text-center text-sm">
              <Link
                href="/forgot-password"
                className="text-primary hover:underline"
              >
                {t("auth.forgotPassword")}
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>
    </TooltipProvider>
  );
}
