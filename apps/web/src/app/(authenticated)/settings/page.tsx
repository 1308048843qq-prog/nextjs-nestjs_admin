"use client";

import { useTranslation } from "react-i18next";
import { useCurrentPageMeta } from "@/hooks/use-current-page-meta";
import { SectionPageLayout } from "@/components/layout/components/section-page-layout";

export default function SettingsPage() {
  const { t } = useTranslation();
  const { icon: PageIcon, title: pageTitle } = useCurrentPageMeta();

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title icon={PageIcon}>{pageTitle}</SectionPageLayout.Title>
      <SectionPageLayout.Content>
        <div className="text-muted-foreground py-12 text-center">
          {t("common.noData")}
        </div>
      </SectionPageLayout.Content>
    </SectionPageLayout>
  );
}
