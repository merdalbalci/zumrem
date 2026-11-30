import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/PageHeader";
import { logout } from "@/app/actions";

export const metadata = { title: "Ayarlar" };

export default async function SettingsPage() {
  const me = await requireUser();
  const items = [
    { href: "/settings/profile", title: "Profil", desc: "Fotoğraf, kapak, ad, biyografi, üniversite ve mezuniyet yılı" },
    { href: "/settings/account", title: "Hesap", desc: "Kullanıcı adı, e-posta ve şifre" },
    { href: "/settings/privacy", title: "Gizlilik ve engellenenler", desc: "Kimler sana mesaj atabilir, engellediğin hesaplar" },
    { href: "/settings/appearance", title: "Görünüm", desc: "Açık, koyu veya cihazına göre tema" },
    { href: "/install", title: "Uygulamayı yükle", desc: "Zümrem'i telefonuna, tabletine veya bilgisayarına uygulama olarak kur" },
    ...(me.isAdmin ? [{ href: "/admin", title: "Yönetici paneli", desc: "Şikâyetler, üyeler ve site istatistikleri" }] : []),
  ];
  const dangerItems = [
    { href: "/settings/delete", title: "Hesabı sil", desc: "Hesabını ve tüm verilerini kalıcı olarak sil", danger: true },
  ];
  return (
    <>
      <PageHeader title="Ayarlar" subtitle={`@${me.username}`} />
      <nav>
        {items.map((it) => (
          <Link key={it.href} href={it.href} className="flex items-center justify-between border-b border-line px-4 py-4 hover:bg-hover">
            <span>
              <span className={`block font-semibold ${"danger" in it && it.danger ? "text-red-500" : ""}`}>{it.title}</span>
              <span className="block text-sm text-muted">{it.desc}</span>
            </span>
            <span className="text-xl text-muted" aria-hidden>›</span>
          </Link>
        ))}
        <form action={logout}>
          <button className="flex w-full items-center justify-between border-b border-line px-4 py-4 text-left hover:bg-hover">
            <span>
              <span className="block font-semibold">Çıkış yap</span>
              <span className="block text-sm text-muted">Bu cihazdaki oturumunu kapat</span>
            </span>
            <span className="text-xl text-muted" aria-hidden>›</span>
          </button>
        </form>
        {dangerItems.map((it) => (
          <Link key={it.href} href={it.href} className="flex items-center justify-between border-b border-line px-4 py-4 hover:bg-hover">
            <span>
              <span className="block font-semibold text-red-500">{it.title}</span>
              <span className="block text-sm text-muted">{it.desc}</span>
            </span>
            <span className="text-xl text-muted" aria-hidden>›</span>
          </Link>
        ))}
      </nav>
    </>
  );
}
