import Link from "next/link";
import { AuthForm } from "@/components/AuthForm";

export const metadata = { title: "Kayıt ol" };

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ silindi?: string }> }) {
  const { silindi } = await searchParams;
  return (
    <>
      {silindi && (
        <p className="mb-6 rounded-xl bg-emerald-500/10 px-4 py-3 text-sm text-emerald-600">
          Hesabın ve tüm verilerin silindi. Bir gün yeniden katılmak istersen buradayız.
        </p>
      )}
      <h1 className="mb-2 text-3xl font-extrabold">Hesabını oluştur</h1>
      <p className="mb-6 text-muted">Bölüm öğrencileri ve mezunlarıyla buluş. Paylaş, takip et, sohbet et.</p>
      <AuthForm mode="register" />
      <p className="mt-6 text-muted">
        Zaten hesabın var mı? <Link href="/login" className="text-accent hover:underline">Giriş yap</Link>
      </p>
    </>
  );
}
