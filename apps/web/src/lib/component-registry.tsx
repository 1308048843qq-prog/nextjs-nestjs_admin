import dynamic from "next/dynamic";
import type { ComponentType } from "react";

// Lazy-loaded component map
// Keys match the 'component' field in the backend SysMenu table
const componentMap: Record<string, ComponentType> = {
  "dashboard/overview": dynamic(
    () => import("@/app/(authenticated)/dashboard/overview/page")
  ),
  "dashboard/analytics": dynamic(
    () => import("@/app/(authenticated)/dashboard/analytics/page")
  ),
  "settings": dynamic(
    () => import("@/app/(authenticated)/settings/page")
  ),
  "system/user": dynamic(
    () => import("@/app/(authenticated)/system/user/page")
  ),
  "system/role": dynamic(
    () => import("@/app/(authenticated)/system/role/page")
  ),
  "system/menu": dynamic(
    () => import("@/app/(authenticated)/system/menu/page")
  ),
  "org/dept": dynamic(
    () => import("@/app/(authenticated)/org/dept/page")
  ),
  "org/post": dynamic(
    () => import("@/app/(authenticated)/org/post/page")
  ),
  "system/dict": dynamic(
    () => import("@/app/(authenticated)/system/dict/page")
  ),
  "system/config": dynamic(
    () => import("@/app/(authenticated)/system/config/page")
  ),
  "system/tenant": dynamic(
    () => import("@/app/(authenticated)/system/tenant/page")
  ),
  "system/file": dynamic(
    () => import("@/app/(authenticated)/system/file/page")
  ),
  "system/file-config": dynamic(
    () => import("@/app/(authenticated)/system/file-config/page")
  ),
  "system/notice": dynamic(
    () => import("@/app/(authenticated)/system/notice/page")
  ),
  "log/loginlog": dynamic(
    () => import("@/features/log/loginlog/page")
  ),
  "log/operlog": dynamic(
    () => import("@/features/log/operlog/page")
  ),
  "monitor/job": dynamic(
    () => import("@/features/monitor/job/page")
  ),
  "monitor/online": dynamic(
    () => import("@/features/monitor/online/page")
  ),
  "monitor/server": dynamic(
    () => import("@/features/monitor/server/page")
  ),
  "system/chat": dynamic(
    () => import("@/app/(authenticated)/system/chat/page")
  ),
  "monitor/access-log": dynamic(
    () => import("@/features/monitor/access-log/page")
  ),
};

export function getComponent(componentKey: string): ComponentType | null {
  return componentMap[componentKey] ?? null;
}
