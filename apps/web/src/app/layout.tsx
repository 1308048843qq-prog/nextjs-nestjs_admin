import type { Metadata } from "next";
import "@/styles/index.css";
import { Providers } from "@/components/providers";

export const metadata: Metadata = {
  title: "Mars Admin",
  description: "Modern Enterprise Management Scaffold",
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
