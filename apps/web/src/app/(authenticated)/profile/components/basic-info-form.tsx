"use client"

import { useRef, useState } from "react"
import { toast } from "sonner"
import { useTranslation } from "react-i18next"
import { useMutation } from "@tanstack/react-query"
import { Camera } from "lucide-react"
import { profileApi, storageApi } from "@/lib/api"
import { useAuthStore } from "@/stores/auth-store"
import { genderKey } from "@/lib/i18n-enums"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

interface BasicForm {
  nickname: string
  email: string
  phone: string
  gender: number
  avatar: string
}

export function BasicInfoForm() {
  const { t } = useTranslation()
  const { auth } = useAuthStore()
  const user = auth.user
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [form, setForm] = useState<BasicForm>({
    nickname: user?.nickname ?? "",
    email: user?.email ?? "",
    phone: "",
    gender: 0,
    avatar: user?.avatar ?? "",
  })

  const uploadMutation = useMutation({
    mutationFn: (file: File) => storageApi.upload(file),
    onSuccess: (res) => {
      setForm((p) => ({ ...p, avatar: res.url }))
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.loadFail")),
  })

  const updateMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => profileApi.update(data),
    onSuccess: () => {
      toast.success(t("profile.updateSuccess"))
      // 同步到全局状态，让头部头像/昵称即时刷新
      if (user) {
        auth.setUser({
          ...user,
          nickname: form.nickname,
          email: form.email,
          avatar: form.avatar,
        })
      }
    },
    onError: (err: any) =>
      toast.error(err?.response?.data?.message || t("common.updateFail")),
  })

  const handlePickFile = () => fileInputRef.current?.click()

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) uploadMutation.mutate(file)
    e.target.value = ""
  }

  const handleSubmit = () => {
    updateMutation.mutate({
      nickname: form.nickname || undefined,
      email: form.email || undefined,
      phone: form.phone || undefined,
      gender: form.gender,
      avatar: form.avatar || undefined,
    })
  }

  const fallback = (form.nickname || user?.username || "U")
    .slice(0, 1)
    .toUpperCase()

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("profile.basicInfo")}</CardTitle>
        <CardDescription>{user?.username}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* 头像 */}
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={handlePickFile}
            className="group relative rounded-full"
            disabled={uploadMutation.isPending}
          >
            <Avatar className="size-16">
              {form.avatar ? <AvatarImage src={form.avatar} alt="avatar" /> : null}
              <AvatarFallback>{fallback}</AvatarFallback>
            </Avatar>
            <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 opacity-0 transition-opacity group-hover:opacity-100">
              <Camera className="h-4 w-4 text-white" />
            </span>
          </button>
          <div>
            <Label className="mb-1 block">{t("profile.avatar")}</Label>
            <Button
              variant="outline"
              size="sm"
              onClick={handlePickFile}
              disabled={uploadMutation.isPending}
            >
              {uploadMutation.isPending
                ? t("common.loading")
                : t("common.actions.edit")}
            </Button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleFileChange}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label className="mb-1.5 block">{t("profile.nickname")}</Label>
            <Input
              value={form.nickname}
              onChange={(e) =>
                setForm((p) => ({ ...p, nickname: e.target.value }))
              }
              placeholder={t("common.inputPlaceholder")}
            />
          </div>
          <div>
            <Label className="mb-1.5 block">{t("profile.email")}</Label>
            <Input
              type="email"
              value={form.email}
              onChange={(e) =>
                setForm((p) => ({ ...p, email: e.target.value }))
              }
              placeholder={t("common.inputPlaceholder")}
            />
          </div>
          <div>
            <Label className="mb-1.5 block">{t("profile.phone")}</Label>
            <Input
              value={form.phone}
              onChange={(e) =>
                setForm((p) => ({ ...p, phone: e.target.value }))
              }
              placeholder={t("common.inputPlaceholder")}
            />
          </div>
          <div>
            <Label className="mb-1.5 block">{t("profile.gender")}</Label>
            <Select
              value={String(form.gender)}
              onValueChange={(v: string | null) =>
                setForm((p) => ({ ...p, gender: Number(v ?? "0") }))
              }
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t("common.selectPlaceholder")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="0">{t(genderKey(0))}</SelectItem>
                <SelectItem value="1">{t(genderKey(1))}</SelectItem>
                <SelectItem value="2">{t(genderKey(2))}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex justify-end">
          <Button onClick={handleSubmit} disabled={updateMutation.isPending}>
            {updateMutation.isPending
              ? t("common.saving")
              : t("common.actions.save")}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
