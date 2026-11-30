import Link from "next/link";
import { AuthForm } from "@/components/AuthForm";
import { APP_NAME } from "@/lib/brand";

export const metadata = { title: "Giriş yap" };

export default function LoginPage() {
  return (
    <>
      <h1 className="mb-6 text-3xl font-extrabold">{APP_NAME}&apos;e giriş yap</h1>
      <AuthForm mode="login" />
      <p className="mt-6 text-muted">
        Hesabın yok mu? <Link href="/register" className="text-accent hover:underline">Kayıt ol</Link>
      </p>
    </>
  );
}
