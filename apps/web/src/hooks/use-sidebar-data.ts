import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "@/stores/auth-store";
import { menuTreeToNavGroups } from "@/lib/menu-transform";
import { type SidebarData } from "@/components/layout/types";

export function useSidebarData(): SidebarData {
  const { t } = useTranslation();
  const menus = useAuthStore((s) => s.auth.menus);

  const navGroups = useMemo(
    () => menuTreeToNavGroups(menus, t),
    [menus, t]
  );

  return { navGroups };
}
