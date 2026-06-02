"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useTranslation } from "react-i18next";
import { useAuthStore, type MenuTreeNode } from "@/stores/auth-store";
import { api } from "@/lib/api";
import { AuthenticatedLayout } from "@/components/layout/components/authenticated-layout";
import { LoadingScreen } from "@/components/ui/loading-screen";

/** Flatten menu tree into a Set of authorized paths. */
function collectPaths(menus: MenuTreeNode[], out: Set<string>) {
  for (const m of menus) {
    if (m.path && m.path !== "#") out.add(m.path);
    if (m.children) collectPaths(m.children, out);
  }
}

let infoLoadedGlobal = false;

export default function AuthLayoutShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useTranslation();
  const { auth } = useAuthStore();
  const [mounted, setMounted] = useState(false);
  const [menusLoaded, setMenusLoaded] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedUser = localStorage.getItem("user");
      const savedToken = localStorage.getItem("token");
      const savedMenus = localStorage.getItem("menus");
      const savedPermissions = localStorage.getItem("permissions");
      const savedRoles = localStorage.getItem("roles");

      if (savedUser && savedToken && !auth.user) {
        try {
          auth.setAuth({
            user: JSON.parse(savedUser),
            token: savedToken,
            menus: savedMenus ? JSON.parse(savedMenus) : [],
            permissions: savedPermissions ? JSON.parse(savedPermissions) : [],
            roles: savedRoles ? JSON.parse(savedRoles) : [],
          });
        } catch (e) {
          console.error("Authenticated layout rehydration failed", e);
        }
      }
    }
    setMounted(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- Only run once on mount
  }, []);

  // Redirect to sign-in if not authenticated
  useEffect(() => {
    if (mounted && !auth.user) {
      router.push(`/sign-in?redirect=${encodeURIComponent(pathname)}`);
    }
  }, [mounted, auth.user, pathname, router]);

  // Load menus from backend to ensure fresh state and prevent stale cache
  useEffect(() => {
    if (mounted && auth.user && !infoLoadedGlobal) {
      loadAuthInfo();
    }
    if (auth.user && auth.menus.length > 0 && !menusLoaded) {
      setMenusLoaded(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- loadAuthInfo guarded by infoLoadedGlobal
  }, [mounted, auth.user, auth.menus.length, menusLoaded]);

  async function loadAuthInfo() {
    if (infoLoadedGlobal) return;
    infoLoadedGlobal = true;
    try {
      const res = await api.get("/api/auth/info", {
        skipErrorHandler: true,
      });
      const { user, roles, permissions, menus } = res.data.data;

      auth.setAuth({
        user: {
          id: user.id,
          username: user.username,
          nickname: user.nickname,
          email: user.email,
          avatar: user.avatar,
          status: user.status,
          deptId: user.deptId,
          deptName: user.deptName,
          tenantId: user.tenantId,
          createdAt: user.createdAt,
        },
        token: auth.token || localStorage.getItem("token") || "",
        menus,
        permissions,
        roles,
      });
      setMenusLoaded(true);
    } catch {
      // If 401, the interceptor handles redirect
      setMenusLoaded(true);
    }
  }

  // Route guard: compute before any early returns (Rules of Hooks)
  const allowedPaths = useMemo(() => {
    const s = new Set<string>();
    collectPaths(auth.menus, s);
    return s;
  }, [auth.menus]);

  const isSuperAdmin = auth.roles.includes('super_admin');
  const isAllowed = isSuperAdmin || allowedPaths.has(pathname);

  if (!mounted) {
    return <LoadingScreen />;
  }

  if (!auth.user) {
    return null;
  }

  if (!menusLoaded) {
    return <LoadingScreen text={t("common.loading")} />;
  }

  if (!isAllowed) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-center space-y-2">
          <h2 className="text-4xl font-bold">403</h2>
          <p className="text-muted-foreground">{t("common.noPermission", "No Permission")}</p>
        </div>
      </div>
    );
  }

  return <AuthenticatedLayout>{children}</AuthenticatedLayout>;
}
