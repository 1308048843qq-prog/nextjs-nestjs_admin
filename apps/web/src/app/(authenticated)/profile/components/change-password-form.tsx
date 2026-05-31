"use client"

import { useState } from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useMutation } from "@tanstack/react-query"
import { profileApi } from "@/lib/api"
import { cryptoApi } from "@/api/auth"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

interface PasswordForm {
  oldPassword: string
  newPassword: string
  confirmPassword: string
}

const emptyForm: PasswordForm = {
  oldPassword: "",
  newPassword: "",
  confirmPassword: "",
}

export function ChangePasswordForm() {
  const { t } = useTranslation()
  const [form, setForm] = useState<PasswordForm>(emptyForm)

  const mutation = useMutation({
    mutationFn: (data: { oldPassword: string; newPassword: string }) =>
      profileApi.changePassword(data),
    onSuccess: () => {
      toast.success(t("profile.passwordChanged"))
      setForm(emptyForm)
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("profile.oldPasswordWrong")),
  })

  const handleSubmit = async () => {
    if (!form.oldPassword || !form.newPassword || !form.confirmPassword) {
      toast.error(t("common.required"))
      return
    }
    if (form.newPassword !== form.confirmPassword) {
      toast.error(t("profile.passwordMismatch"))
      return
    }

    let oldPassword = form.oldPassword
    let newPassword = form.newPassword
    try {
      const cfg = (await cryptoApi.config()) as {
        enabled?: boolean;
        publicKey?: string;
      }
      if (cfg?.enabled && cfg.publicKey) {
        const { default: JSEncrypt } = await import("jsencrypt")
        const encryptor = new JSEncrypt()
        const pemPublicKey = `-----BEGIN PUBLIC KEY-----\n${cfg.publicKey.replace(/(.{64})/g, "$1\n")}\n-----END PUBLIC KEY-----`
        encryptor.setPublicKey(pemPublicKey)
        const encOld = encryptor.encrypt(form.oldPassword)
        const encNew = encryptor.encrypt(form.newPassword)
        if (encOld && encNew) {
          oldPassword = encOld
          newPassword = encNew
        }
      }
    } catch (cryptoErr) {
      console.error("Failed to encrypt password:", cryptoErr)
    }

    mutation.mutate({
      oldPassword,
      newPassword,
    })
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("profile.changePassword")}</CardTitle>
        <CardDescription>{t("profile.title")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="max-w-md space-y-4">
          <div>
            <Label className="mb-1.5 block">
              {t("profile.oldPassword")}{" "}
              <span className="text-destructive">*</span>
            </Label>
            <Input
              type="password"
              value={form.oldPassword}
              onChange={(e) =>
                setForm((p) => ({ ...p, oldPassword: e.target.value }))
              }
              placeholder={t("common.inputPlaceholder")}
            />
          </div>
          <div>
            <Label className="mb-1.5 block">
              {t("profile.newPassword")}{" "}
              <span className="text-destructive">*</span>
            </Label>
            <Input
              type="password"
              value={form.newPassword}
              onChange={(e) =>
                setForm((p) => ({ ...p, newPassword: e.target.value }))
              }
              placeholder={t("common.inputPlaceholder")}
            />
          </div>
          <div>
            <Label className="mb-1.5 block">
              {t("profile.confirmPassword")}{" "}
              <span className="text-destructive">*</span>
            </Label>
            <Input
              type="password"
              value={form.confirmPassword}
              onChange={(e) =>
                setForm((p) => ({ ...p, confirmPassword: e.target.value }))
              }
              placeholder={t("common.inputPlaceholder")}
              onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
            />
          </div>
          <div className="flex justify-end">
            <Button onClick={handleSubmit} disabled={mutation.isPending}>
              {mutation.isPending
                ? t("common.saving")
                : t("common.actions.save")}
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
