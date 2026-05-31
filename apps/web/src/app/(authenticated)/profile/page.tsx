"use client"

import { useState } from "react"
import { useTranslation } from "react-i18next"
import { User, Lock } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { BasicInfoForm } from "./components/basic-info-form"
import { ChangePasswordForm } from "./components/change-password-form"
import { useCurrentPageMeta } from "@/hooks/use-current-page-meta"
import { SectionPageLayout } from "@/components/layout/components/section-page-layout"

export default function ProfilePage() {
  const { t } = useTranslation()
  const { icon: PageIcon, title: pageTitle } = useCurrentPageMeta()
  const [tab, setTab] = useState("basic")

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title icon={PageIcon}>{pageTitle}</SectionPageLayout.Title>
      <SectionPageLayout.Content>
        <Tabs value={tab} onValueChange={setTab} className="space-y-4">
          <TabsList className="grid max-w-[360px] grid-cols-2">
            <TabsTrigger value="basic">
              <User className="mr-2 h-4 w-4" />
              {t("profile.basicInfo")}
            </TabsTrigger>
            <TabsTrigger value="password">
              <Lock className="mr-2 h-4 w-4" />
              {t("profile.changePassword")}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="basic">
            <BasicInfoForm />
          </TabsContent>
          <TabsContent value="password">
            <ChangePasswordForm />
          </TabsContent>
        </Tabs>
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
