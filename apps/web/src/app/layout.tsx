import type { Metadata } from "next";
import "@/styles/index.css";
import { Providers } from "@/components/providers";

// eslint-disable-next-line react-refresh/only-export-components
export const metadata: Metadata = {
  title: "alanbulan-admin",
  description: "alanbulan-admin - Full-stack admin dashboard built with Next.js + NestJS",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
