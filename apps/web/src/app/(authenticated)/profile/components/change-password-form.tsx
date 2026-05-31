"use client"

import { useState } from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useMutation } from "@tanstack/react-query"
import { profileApi } from "@/lib/api"
import { encryptPassword } from "@/lib/crypto"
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

    const oldPassword = await encryptPassword(form.oldPassword)
    const newPassword = await encryptPassword(form.newPassword)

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
