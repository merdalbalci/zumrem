import Link from "next/link";
import { AuthForm } from "@/components/AuthForm";
import { APP_TAGLINE } from "@/lib/brand";

export const metadata = { title: "Kayıt ol" };

export default function RegisterPage() {
  return (
    <>
      <h1 className="mb-2 text-3xl font-extrabold">Hesabını oluştur</h1>
      <p className="mb-6 text-muted">{APP_TAGLINE} topluluğuna katıl. Paylaş, takip et, sohbet et.</p>
      <AuthForm mode="register" />
      <p className="mt-6 text-muted">
        Zaten hesabın var mı? <Link href="/login" className="text-accent hover:underline">Giriş yap</Link>
      </p>
    </>
  );
}
