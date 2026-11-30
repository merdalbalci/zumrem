import type { Metadata, Viewport } from "next";
import "./globals.css";
import { APP_DISCLAIMER, APP_NAME, APP_TAGLINE } from "@/lib/brand";
import { getCurrentUser } from "@/lib/auth";

export const metadata: Metadata = {
  title: { default: `${APP_NAME} · ${APP_TAGLINE}`, template: `%s · ${APP_NAME}` },
  description: APP_DISCLAIMER,
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const me = await getCurrentUser();
  const theme = me?.theme === "DARK" ? "dark" : me?.theme === "LIGHT" ? "light" : undefined;
  return (
    <html lang="tr" data-theme={theme}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
