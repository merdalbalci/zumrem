import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Görsel yüklemeleri (her biri en fazla 5 MB; profil + kapak birlikte) sunucu işlemleriyle gönderiliyor.
    serverActions: { bodySizeLimit: "12mb" },
  },
};

export default nextConfig;
