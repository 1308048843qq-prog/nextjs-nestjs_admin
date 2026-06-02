import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@repo/shared"],
  turbopack: {
    root: "../../",
  },
  allowedDevOrigins: [
    "localhost:3000",
    "admin.lvh.me:3000",
    "tenant1.lvh.me:3000",
    "admin.lvh.me",
    "tenant1.lvh.me"
  ],
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: "http://localhost:4000/api/:path*",
      },
    ];
  },
};

export default nextConfig;
