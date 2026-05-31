"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/context/theme-provider";
import { ThemeCustomizationProvider } from "@/context/theme-customization-provider";
import { FontProvider } from "@/context/font-provider";
import { DirectionProvider } from "@/context/direction-provider";
import { Toaster } from "@/components/ui/sonner";
import { useState, useEffect } from "react";
import { usePublicConfig } from "@/hooks/use-public-config";
import "@/i18n/config";

function DevtoolGuard({ children }: { children: React.ReactNode }) {
  const { publicConfig } = usePublicConfig();

  useEffect(() => {
    if (
      process.env.NODE_ENV === "production" &&
      publicConfig?.security?.disableDevtool === true
    ) {
      import("disable-devtool").then((mod) => {
        const disableDevtool = mod.default || mod;
        disableDevtool();
      });
    }
  }, [publicConfig]);

  return <>{children}</>;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <ThemeProvider defaultTheme="system">
      <ThemeCustomizationProvider>
        <FontProvider>
          <DirectionProvider>
            <QueryClientProvider client={queryClient}>
              <DevtoolGuard>
                <TooltipProvider>
                  {children}
                  <Toaster />
                </TooltipProvider>
              </DevtoolGuard>
            </QueryClientProvider>
          </DirectionProvider>
        </FontProvider>
      </ThemeCustomizationProvider>
    </ThemeProvider>
  );
}
