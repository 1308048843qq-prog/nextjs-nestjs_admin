"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import Link from "next/link";
import { authApi, cryptoApi } from "@/api/auth";

export function ForgotPasswordForm() {
  const { t } = useTranslation();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [sendingCode, setSendingCode] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  // 发送验证码后进入 60 秒冷却。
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
      toast.error(t("auth.enterRegisteredEmail"));
      return;
    }
    try {
      setSendingCode(true);
      await authApi.emailCode(email.trim(), "reset");
      toast.success(t("auth.codeSent"));
      setCooldown(60);
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error?.response?.data?.message || t("auth.codeSendFail"));
    } finally {
      setSendingCode(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!code.trim()) {
      toast.error(t("auth.enterEmailCode"));
      return;
    }
    if (newPassword !== confirm) {
      toast.error(t("auth.passwordMismatch"));
      return;
    }
    setLoading(true);
    try {
      let finalPassword = newPassword;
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
          const encrypted = encryptor.encrypt(newPassword);
          if (encrypted) {
            finalPassword = encrypted;
          }
        }
      } catch (cryptoErr) {
        console.error("Failed to encrypt password:", cryptoErr);
      }

      const res = (await authApi.resetPassword({
        email: email.trim(),
        code: code.trim(),
        newPassword: finalPassword,
      })) as { message?: string };
      toast.success(res?.message || t("auth.resetSuccess"));
      router.push("/sign-in");
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      toast.error(error?.response?.data?.message || t("auth.resetFail"));
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("auth.forgotPasswordTitle")}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">{t("auth.email")}</Label>
            <Input
              id="email"
              name="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t("auth.enterRegisteredEmail")}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="code">{t("auth.emailCode")}</Label>
            <div className="flex items-center gap-2">
              <Input
                id="code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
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
          <div className="space-y-2">
            <Label htmlFor="newPassword">{t("auth.newPassword")}</Label>
            <Input
              id="newPassword"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder={t("auth.enterNewPassword")}
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="confirm">{t("auth.confirmPassword")}</Label>
            <Input
              id="confirm"
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder={t("auth.againEnterPassword")}
              required
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? t("auth.sending") : t("auth.resetPassword")}
          </Button>
          <div className="text-center text-sm">
            <Link href="/sign-in" className="text-primary hover:underline">
              {t("auth.backToLogin")}
            </Link>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
