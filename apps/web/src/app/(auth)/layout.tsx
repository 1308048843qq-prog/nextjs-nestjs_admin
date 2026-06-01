"use client";

import { useAuthStore } from "@/stores/auth-store";
import { usePublicConfig } from "@/hooks/use-public-config";
import { useSystemConfig } from "@/hooks/use-system-config";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { HeaderLogo } from "@/components/layout/components/header-logo";
import { Skeleton } from "@/components/ui/skeleton";
import { motion } from "motion/react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { auth } = useAuthStore();
  const user = auth.user;
  usePublicConfig();
  const { systemName, logo, loading, logoLoaded, siteDescription, systemVersion } = useSystemConfig();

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
    <div className="relative flex min-h-svh items-center justify-center overflow-hidden bg-gradient-to-br from-background via-background to-primary/[0.08]">
      {/* 
        殿堂级极简主色调极光背景、精密天体轨道与网格点阵图层。
        100% 动态跟随主题及颜色预设自动变色，设计感饱满，且高保真清晰可见。
        pointer-events-none z-0 确保不干扰任何表单交互。
      */}
      <div className="pointer-events-none absolute inset-0 z-0 select-none overflow-hidden">
        {/* 左上偏中的主色柔和极光晕（使用 motion 硬件加速做平滑呼吸、漂移与超慢自转） */}
        <motion.div 
          className="absolute -left-[15%] -top-[25%] h-[800px] w-[800px] rounded-full bg-primary/[0.22] opacity-95 blur-[140px] origin-center"
          animate={{
            scale: [1, 1.08, 0.95, 1],
            x: [0, 30, -15, 0],
            y: [0, -20, 15, 0],
            rotate: [0, 120, 240, 360],
          }}
          transition={{
            duration: 35,
            ease: "easeInOut",
            repeat: Infinity,
          }}
        />
        
        {/* 右下偏中的副色柔和极光晕 */}
        <motion.div 
          className="absolute -right-[15%] -bottom-[25%] h-[700px] w-[700px] rounded-full bg-primary/[0.18] opacity-85 blur-[120px] origin-center"
          animate={{
            scale: [1, 0.92, 1.08, 1],
            x: [0, -25, 20, 0],
            y: [0, 20, -15, 0],
            rotate: [0, -120, -240, -360],
          }}
          transition={{
            duration: 40,
            ease: "easeInOut",
            repeat: Infinity,
          }}
        />
        
        {/* 精密点阵径向格栅，如高级设计图纸般质感分明 */}
        <div 
          className="absolute inset-0 opacity-[0.18] dark:opacity-[0.22]"
          style={{
            backgroundImage: `radial-gradient(var(--primary) 1.5px, transparent 1.5px)`,
            backgroundSize: '28px 28px',
            maskImage: 'radial-gradient(ellipse at center, white, transparent 75%)',
            WebkitMaskImage: 'radial-gradient(ellipse at center, white, transparent 75%)'
          }}
        />

        {/* 
          精密天体同心圆轨道与动态贝塞尔数学流线。
          完全绑定为 var(--primary)，随 Preset 自适应变色，不透明度提升至 0.20 (浅色) / 0.32 (深色)。
          使用 inline-style 强制双内核 Mask 遮罩渲染，避开 Tailwind 任意值兼容漏洞，100% 显现。
        */}
        <svg 
          className="absolute inset-0 h-full w-full opacity-[0.20] dark:opacity-[0.32]" 
          style={{
            maskImage: 'radial-gradient(ellipse at center, white, transparent 85%)',
            WebkitMaskImage: 'radial-gradient(ellipse at center, white, transparent 85%)',
          }}
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* 圆形轨道 1：中心在 (20%, 30%)，半径 350 */}
          <circle cx="20%" cy="30%" r="350" fill="none" stroke="var(--primary)" strokeWidth="1.2" opacity="0.45" />
          <motion.circle 
            cx="20%" 
            cy="30%" 
            r="356" 
            fill="none" 
            stroke="var(--primary)" 
            strokeWidth="0.8" 
            strokeDasharray="4 12" 
            opacity="0.65"
            animate={{ strokeDashoffset: [-120, 0] }}
            transition={{
              duration: 40,
              ease: "linear",
              repeat: Infinity,
            }}
          />
          {/* 圆形轨道 1 的流星流光段 */}
          <motion.circle 
            cx="20%" 
            cy="30%" 
            r="350" 
            fill="none" 
            stroke="var(--primary)" 
            strokeWidth="2.2" 
            strokeDasharray="80 1200" 
            opacity="0.8"
            animate={{ strokeDashoffset: [1200, -1200] }}
            transition={{
              duration: 12,
              ease: "linear",
              repeat: Infinity,
            }}
          />

          {/* 圆形轨道 2：中心在 (85%, 75%)，半径 280 */}
          <circle cx="85%" cy="75%" r="280" fill="none" stroke="var(--primary)" strokeWidth="1.2" opacity="0.45" />
          <motion.circle 
            cx="85%" 
            cy="75%" 
            r="284" 
            fill="none" 
            stroke="var(--primary)" 
            strokeWidth="0.8" 
            strokeDasharray="3 9" 
            opacity="0.65"
            animate={{ strokeDashoffset: [0, 120] }}
            transition={{
              duration: 25,
              ease: "linear",
              repeat: Infinity,
            }}
          />
          {/* 圆形轨道 2 的流星流光段（反向流动） */}
          <motion.circle 
            cx="85%" 
            cy="75%" 
            r="280" 
            fill="none" 
            stroke="var(--primary)" 
            strokeWidth="2.2" 
            strokeDasharray="60 1000" 
            opacity="0.8"
            animate={{ strokeDashoffset: [-1000, 1000] }}
            transition={{
              duration: 15,
              ease: "linear",
              repeat: Infinity,
            }}
          />

          {/* 极富动感的贝塞尔数学流线与掠过流光 */}
          <path d="M-100,300 C200,450 600,100 1300,400" fill="none" stroke="var(--primary)" strokeWidth="1.5" opacity="0.4" />
          <motion.path 
            d="M-100,300 C200,450 600,100 1300,400" 
            fill="none" 
            stroke="var(--primary)" 
            strokeWidth="2.2" 
            strokeDasharray="120 1800" 
            opacity="0.75"
            animate={{ strokeDashoffset: [1800, -1800] }}
            transition={{
              duration: 12,
              ease: "linear",
              repeat: Infinity,
            }}
          />

          <motion.path 
            d="M-50,500 C500,200 700,700 1400,300" 
            fill="none" 
            stroke="var(--primary)" 
            strokeWidth="1.0" 
            strokeDasharray="6 8" 
            opacity="0.5"
            animate={{ strokeDashoffset: [-120, 0] }}
            transition={{
              duration: 40,
              ease: "linear",
              repeat: Infinity,
            }}
          />

          <path d="M200,-100 C300,700 900,300 1200,1000" fill="none" stroke="var(--primary)" strokeWidth="1.2" opacity="0.4" />
          <motion.path 
            d="M200,-100 C300,700 900,300 1200,1000" 
            fill="none" 
            stroke="var(--primary)" 
            strokeWidth="2.2" 
            strokeDasharray="100 1600" 
            opacity="0.75"
            animate={{ strokeDashoffset: [-1600, 1600] }}
            transition={{
              duration: 15,
              ease: "linear",
              repeat: Infinity,
            }}
          />
        </svg>

        {/* 漂浮发光精致星尘微粒，增强三维空间纵深感 */}
        <div className="absolute inset-0 z-0">
          <motion.div 
            className="absolute left-[15%] top-[25%] size-1.5 rounded-full bg-primary/70 blur-[0.5px]"
            animate={{
              y: [0, -25, 0],
              x: [0, 15, 0],
              opacity: [0.15, 0.65, 0.15]
            }}
            transition={{
              duration: 12,
              ease: "easeInOut",
              repeat: Infinity,
            }}
          />
          <motion.div 
            className="absolute left-[45%] top-[15%] size-2 rounded-full bg-primary/60 blur-[0.5px]"
            animate={{
              y: [0, 20, 0],
              x: [0, -20, 0],
              opacity: [0.2, 0.7, 0.2]
            }}
            transition={{
              duration: 16,
              ease: "easeInOut",
              repeat: Infinity,
            }}
          />
          <motion.div 
            className="absolute left-[75%] top-[35%] size-1 rounded-full bg-primary/80 blur-[0.5px]"
            animate={{
              y: [0, -15, 0],
              x: [0, -15, 0],
              opacity: [0.1, 0.5, 0.1]
            }}
            transition={{
              duration: 14,
              ease: "easeInOut",
              repeat: Infinity,
            }}
          />
          <motion.div 
            className="absolute left-[25%] bottom-[20%] size-2 rounded-full bg-primary/50 blur-[0.5px]"
            animate={{
              y: [0, 25, 0],
              x: [0, 20, 0],
              opacity: [0.15, 0.6, 0.15]
            }}
            transition={{
              duration: 18,
              ease: "easeInOut",
              repeat: Infinity,
            }}
          />
          <motion.div 
            className="absolute left-[60%] bottom-[30%] size-1.5 rounded-full bg-primary/70 blur-[0.5px]"
            animate={{
              y: [0, -20, 0],
              x: [0, 10, 0],
              opacity: [0.2, 0.7, 0.2]
            }}
            transition={{
              duration: 13,
              ease: "easeInOut",
              repeat: Infinity,
            }}
          />
          <motion.div 
            className="absolute right-[15%] top-[40%] size-2 rounded-full bg-primary/60 blur-[0.5px]"
            animate={{
              y: [0, 20, 0],
              x: [0, -15, 0],
              opacity: [0.1, 0.5, 0.1]
            }}
            transition={{
              duration: 15,
              ease: "easeInOut",
              repeat: Infinity,
            }}
          />
          <motion.div 
            className="absolute right-[25%] bottom-[15%] size-1.5 rounded-full bg-primary/80 blur-[0.5px]"
            animate={{
              y: [0, -25, 0],
              x: [0, 15, 0],
              opacity: [0.2, 0.8, 0.2]
            }}
            transition={{
              duration: 11,
              ease: "easeInOut",
              repeat: Infinity,
            }}
          />
        </div>
      </div>

      <div className="relative z-10 w-full max-w-md px-4 py-8">
        <div className="mb-8 flex flex-col items-center gap-3">
          <div className="flex size-14 shrink-0 items-center justify-center">
            {loading ? (
              <Skeleton className="size-full rounded-xl" />
            ) : (
              <HeaderLogo
                src={logo}
                alt={systemName}
                loading={loading}
                logoLoaded={logoLoaded}
                className="size-full rounded-xl object-contain"
              />
            )}
          </div>
          <div className="flex flex-col items-center gap-1">
            <h1 className="text-xl font-bold tracking-tight">
              {loading ? <Skeleton className="h-6 w-32" /> : systemName}
            </h1>
            {(siteDescription || loading) && (
              <div className="text-muted-foreground text-center text-sm">
                {loading ? <Skeleton className="h-4 w-48" /> : siteDescription}
              </div>
            )}
          </div>
          {!loading && systemVersion && (
            <span className="text-muted-foreground/50 text-xs">
              {systemVersion}
            </span>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}
