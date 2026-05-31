"use client"

import { useQuery } from "@tanstack/react-query"
import { useTranslation } from "react-i18next"
import { sysConfigApi } from "@/lib/api"
import { useCurrentPageMeta } from "@/hooks/use-current-page-meta"
import { SectionPageLayout } from "@/components/layout/components/section-page-layout"
import type { SysConfigGroup } from "@/types/system"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import { Skeleton } from "@/components/ui/skeleton"
import { FORM_REGISTRY } from "./components/registry"
import { GenericConfigForm } from "./components/groups/generic-form"

export default function ConfigManagementPage() {
  const { t } = useTranslation()
  const { icon: PageIcon, title: pageTitle } = useCurrentPageMeta()
  const { data: result, isLoading } = useQuery({
    queryKey: ["sys-config"],
    queryFn: () => sysConfigApi.list(),
  })

  // 统一解包后按 sort 排序，保证 14 个分组的展示次序与原版一致。
  const groups: SysConfigGroup[] = (
    Array.isArray(result) ? result : (result?.data ?? [])
  )
    .slice()
    .sort((a: SysConfigGroup, b: SysConfigGroup) => (a.sort ?? 0) - (b.sort ?? 0))

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title icon={PageIcon}>{pageTitle}</SectionPageLayout.Title>
      <SectionPageLayout.Content>
        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-9 w-full max-w-xl" />
            <Skeleton className="h-64 w-full max-w-3xl" />
          </div>
        ) : groups.length === 0 ? (
          <div className="text-muted-foreground py-10 text-center text-sm">
            {t("system.config.noGroups")}
          </div>
        ) : (
          <Tabs defaultValue={groups[0]?.groupCode}>
            {/* 14 个分组用单行横向滚动的 line 风格 tab，避免在固定高度药丸条里挤压换行 */}
            <div className="overflow-x-auto pb-1">
              <TabsList variant="line" className="w-max">
                {groups.map((g) => (
                  <TabsTrigger
                    key={g.groupCode}
                    value={g.groupCode}
                    className="flex-none"
                  >
                    {t(`system.config.groups.${g.groupCode}`, g.groupName)}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>
            {groups.map((g) => {
              const Form = FORM_REGISTRY[g.groupCode] ?? GenericConfigForm
              return (
                <TabsContent key={g.groupCode} value={g.groupCode} className="pt-4">
                  <Form group={g} />
                </TabsContent>
              )
            })}
          </Tabs>
        )}
      </SectionPageLayout.Content>
    </SectionPageLayout>
  )
}
