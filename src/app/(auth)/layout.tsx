import { redirect } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { LogoIcon } from "@/components/icons";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getCurrentUser()) redirect("/");
  return (
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <Link href="/" className="mb-6 text-accent" aria-label="Ana sayfa">
        <LogoIcon className="h-12 w-12" />
      </Link>
      <div className="w-full max-w-sm">{children}</div>
    </div>
  );
}
