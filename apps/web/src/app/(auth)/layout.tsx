"use client";

import { useAuthStore } from "@/stores/auth-store";
import { usePublicConfig } from "@/hooks/use-public-config";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { auth } = useAuthStore();
  const user = auth.user;
  // 登录/注册页加载公开配置：品牌（名称/Logo）与验证码/注册开关。
  usePublicConfig();

  useEffect(() => {
    if (!user && typeof window !== "undefined") {
      const savedUser = localStorage.getItem("user");
      const savedToken = localStorage.getItem("token");
      const savedMenus = localStorage.getItem("menus");
      const savedPermissions = localStorage.getItem("permissions");
      const savedRoles = localStorage.getItem("roles");

      if (savedUser && savedToken) {
        try {
          auth.setAuth({
            user: JSON.parse(savedUser),
            token: savedToken,
            menus: savedMenus ? JSON.parse(savedMenus) : [],
            permissions: savedPermissions ? JSON.parse(savedPermissions) : [],
            roles: savedRoles ? JSON.parse(savedRoles) : [],
          });
        } catch (e) {
          console.error("Rehydration failed", e);
        }
      }
    }
  }, [user, auth]);

  useEffect(() => {
    if (user) {
      router.push("/dashboard");
    }
  }, [user, router]);

  return (
    <div className="bg-background flex min-h-svh items-center justify-center">
      <div className="w-full max-w-md px-4">{children}</div>
    </div>
  );
}
