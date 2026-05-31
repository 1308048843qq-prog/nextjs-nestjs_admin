"use client";

import { useMemo } from "react";
import { useParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import { useAuthStore, type MenuTreeNode } from "@/stores/auth-store";
import { getComponent } from "@/lib/component-registry";
import { getIcon } from "@/lib/icon-utils";
import { SectionPageLayout } from "@/components/layout/components/section-page-layout";
import { PageActionsProvider, usePageActions } from "@/components/layout/components/page-actions-context";
import { PageTitleProvider, usePageTitle } from "@/components/layout/components/page-title-context";

/**
 * Inner wrapper that reads titleOverride and actions from context
 * and renders them in the appropriate SectionPageLayout slots.
 */
function PageShell({ icon, defaultTitle, children }: { icon?: React.ElementType; defaultTitle: string; children: React.ReactNode }) {
  const { titleOverride } = usePageTitle();
  const { actions } = usePageActions();

  return (
    <SectionPageLayout>
      <SectionPageLayout.Title icon={titleOverride ? undefined : icon}>
        {titleOverride ?? defaultTitle}
      </SectionPageLayout.Title>
      {actions != null && (
        <SectionPageLayout.Actions>{actions}</SectionPageLayout.Actions>
      )}
      <SectionPageLayout.Content>
        <PageActionsProvider>{children}</PageActionsProvider>
      </SectionPageLayout.Content>
    </SectionPageLayout>
  );
}

export default function DynamicPage() {
  const params = useParams();
  const { t } = useTranslation();
  const { menus } = useAuthStore((s) => s.auth);

  // Build slug path from catch-all segments
  const slug = params.slug as string[];
  const currentPath = slug ? `/${slug.join("/")}` : "";

  // Find the menu item matching this path
  const menuItem = useMemo(() => {
    return findMenuByPath(menus, currentPath);
  }, [menus, currentPath]);

  // Get the component from registry
  const Component = useMemo(() => {
    if (!menuItem?.component) return null;
    return getComponent(menuItem.component);
  }, [menuItem]);

  // Resolve icon and title from menu data
  const IconComponent = useMemo(
    () => (menuItem?.icon ? getIcon(menuItem.icon) : undefined),
    [menuItem?.icon]
  );

  const pageTitle = useMemo(() => {
    if (!menuItem?.title) return "";
    return t(menuItem.title) || menuItem.title;
  }, [menuItem?.title, t]);

  // Loading state while menus haven't been loaded yet
  if (menus.length === 0) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <div className="text-muted-foreground text-sm">
          {t("common.loading")}
        </div>
      </div>
    );
  }

  // Route not in user's menu tree
  if (!menuItem) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-2">
        <h2 className="text-2xl font-bold">403</h2>
        <p className="text-muted-foreground text-sm">
          {t("common.noData")}
        </p>
      </div>
    );
  }

  // Component not found in registry
  if (!Component) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-2">
        <h2 className="text-2xl font-bold">404</h2>
        <p className="text-muted-foreground text-sm">
          {t("common.loadFail")}: {menuItem.component}
        </p>
      </div>
    );
  }

  return (
    <PageTitleProvider>
      <PageShell icon={IconComponent} defaultTitle={pageTitle}>
        <Component />
      </PageShell>
    </PageTitleProvider>
  );
}

// Recursive search through menu tree
function findMenuByPath(
  menus: MenuTreeNode[],
  path: string
): MenuTreeNode | null {
  for (const menu of menus) {
    if (menu.path === path) return menu;
    if (menu.children) {
      const found = findMenuByPath(menu.children, path);
      if (found) return found;
    }
  }
  return null;
}
