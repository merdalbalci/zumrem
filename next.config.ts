import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Görsel yüklemeleri (en fazla 5 MB) sunucu işlemleriyle gönderiliyor.
    serverActions: { bodySizeLimit: "6mb" },
  },
};

export default nextConfig;
