import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { getUnreadCounts } from "@/lib/unread";
import { db } from "@/lib/db";
import { hiddenUserIds } from "@/lib/blocks";
import { logout } from "@/app/actions";
import { Nav } from "@/components/Nav";
import { ViewerProvider } from "@/components/Viewer";
import { Avatar } from "@/components/Avatar";
import { FollowButton } from "@/components/FollowButton";
import { LogoIcon, QuoteIcon } from "@/components/icons";
import { APP_DISCLAIMER, APP_NAME, APP_TAGLINE } from "@/lib/brand";

export default async function MainLayout({ children }: { children: React.ReactNode }) {
  const me = await getCurrentUser();
  const unread = me ? await getUnreadCounts(me.id, me.isAdmin) : { notifications: 0, messages: 0, reports: 0 };
  const suggestions = me
    ? await db.user.findMany({
        where: {
          id: { notIn: [me.id, ...(await hiddenUserIds(me.id))] },
          suspendedAt: null,
          followers: { none: { followerId: me.id } },
        },
        orderBy: { followers: { _count: "desc" } },
        take: 4,
        select: { id: true, username: true, displayName: true, avatarUrl: true },
      })
    : [];

  return (
    <ViewerProvider viewer={me ? { id: me.id, isAdmin: me.isAdmin } : null}>
    <div className="mx-auto flex min-h-screen max-w-7xl justify-center">
      <aside className="sticky top-0 hidden h-screen shrink-0 flex-col justify-between px-2 py-2 sm:flex xl:w-64">
        <div className="flex flex-col gap-2">
          <Link href="/" className="flex w-fit items-center gap-3 rounded-full p-3 hover:bg-hover" aria-label={`${APP_NAME} ana sayfa`}>
            <LogoIcon className="h-8 w-8 shrink-0 text-accent" />
            <span className="hidden leading-tight xl:block">
              <span className="block text-xl font-extrabold">{APP_NAME}</span>
              <span className="block text-xs text-muted">{APP_TAGLINE}</span>
            </span>
          </Link>
          <Nav username={me?.username ?? null} unread={unread} isAdmin={!!me?.isAdmin} />
          {me && (
            <Link
              href="/compose"
              className="mt-3 flex items-center justify-center rounded-full bg-accent p-3 font-bold text-white hover:opacity-90 xl:py-3.5 xl:text-lg"
            >
              <QuoteIcon className="h-6 w-6 xl:hidden" />
              <span className="hidden xl:inline">Paylaş</span>
            </Link>
          )}
        </div>
        {me ? (
          <form action={logout} className="mb-2">
            <button className="flex w-full items-center gap-3 rounded-full p-3 text-left hover:bg-hover" title="Çıkış yap">
              <Avatar user={me} size={40} />
              <span className="hidden min-w-0 flex-1 xl:block">
                <span className="block truncate font-semibold">{me.displayName}</span>
                <span className="block truncate text-sm text-muted">@{me.username}</span>
                <span className="mt-0.5 block text-sm font-semibold text-red-500">Çıkış yap</span>
              </span>
            </button>
          </form>
        ) : (
          <div className="mb-4 hidden flex-col gap-2 xl:flex">
            <Link href="/register" className="rounded-full bg-accent py-2.5 text-center font-bold text-white">Kayıt ol</Link>
            <Link href="/login" className="rounded-full border border-line py-2.5 text-center font-bold">Giriş yap</Link>
          </div>
        )}
      </aside>

      <main className={`min-h-screen w-full max-w-[600px] border-line sm:border-x sm:pb-0 ${me ? "pb-16" : "pb-36"}`}>{children}</main>

      <aside className="sticky top-0 hidden h-screen w-80 shrink-0 flex-col gap-4 overflow-y-auto px-6 py-3 lg:flex">
        <form action="/search" className="relative">
          <input
            name="q"
            placeholder="Ara"
            className="w-full rounded-full border border-transparent bg-card px-5 py-3 outline-none focus:border-accent"
          />
        </form>
        {!me && (
          <div className="rounded-2xl border border-line p-4">
            <h2 className="text-xl font-bold">{APP_NAME}&apos;de yeni misin?</h2>
            <p className="mt-1 text-sm text-muted">Bölüm öğrencileri ve mezunlarıyla buluş: paylaş, takip et, sohbet et.</p>
            <Link href="/register" className="mt-4 block rounded-full bg-accent py-2.5 text-center font-bold text-white">Hesap oluştur</Link>
            <Link href="/login" className="mt-2 block rounded-full border border-line py-2.5 text-center font-bold">Giriş yap</Link>
          </div>
        )}
        {suggestions.length > 0 && (
          <div className="rounded-2xl border border-line">
            <h2 className="px-4 pt-3 text-xl font-bold">Kimi takip etmeli</h2>
            <ul className="py-2">
              {suggestions.map((u) => (
                <li key={u.id}>
                  <Link href={`/u/${u.username}`} className="flex items-center gap-3 px-4 py-2.5 hover:bg-hover">
                    <Avatar user={u} size={40} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{u.displayName}</span>
                      <span className="block truncate text-sm text-muted">@{u.username}</span>
                    </span>
                    <FollowButton userId={u.id} following={false} loggedIn small />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
        <a href="/install" className="flex items-center gap-3 rounded-2xl border border-line p-3 hover:bg-hover">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/icons/icon-192.png" alt="" className="h-10 w-10 rounded-xl" />
          <span>
            <span className="block font-semibold">Uygulamayı yükle</span>
            <span className="block text-sm text-muted">Telefon, tablet ve bilgisayar</span>
          </span>
        </a>
        <footer className="px-4 text-xs leading-relaxed text-muted">
          <p>{APP_DISCLAIMER}</p>
          <p className="mt-2">© {new Date().getFullYear()} {APP_NAME}</p>
        </footer>
      </aside>
      <div className="sm:hidden">
        <Nav username={me?.username ?? null} unread={unread} isAdmin={!!me?.isAdmin} />
      </div>
    </div>
    </ViewerProvider>
  );
}
