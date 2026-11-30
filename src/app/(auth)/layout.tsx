import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { LogoIcon } from "@/components/icons";
import { APP_DISCLAIMER, APP_NAME, APP_TAGLINE } from "@/lib/brand";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getCurrentUser()) redirect("/");
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <Link href="/" className="mb-8 flex flex-col items-center gap-2 text-center" aria-label="Ana sayfa">
        <LogoIcon className="h-12 w-12 text-accent" />
        <span className="text-2xl font-extrabold">{APP_NAME}</span>
        <span className="text-sm text-muted">{APP_TAGLINE}</span>
      </Link>
      <div className="w-full max-w-sm">{children}</div>
      <Link href="/install" className="mt-8 flex items-center gap-2 rounded-full border border-line px-4 py-2 text-sm font-semibold hover:bg-hover">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon-192.png" alt="" className="h-6 w-6 rounded-md" /> Uygulamayı telefonuna yükle
      </Link>
      <p className="mt-6 max-w-sm text-center text-xs leading-relaxed text-muted">{APP_DISCLAIMER}</p>
    </div>
  );
}
