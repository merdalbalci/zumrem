"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BellIcon, GearIcon, HomeIcon, MailIcon, SearchIcon, ShieldIcon, UserIcon } from "./icons";

type Item = { href: string; label: string; Icon: (p: { className?: string; filled?: boolean }) => React.ReactElement; badge?: number };

export function Nav({
  username,
  unread,
  isAdmin = false,
}: {
  username: string | null;
  unread: { notifications: number; messages: number; reports?: number };
  isAdmin?: boolean;
}) {
  const path = usePathname();
  const items: Item[] = [
    { href: "/", label: "Ana Sayfa", Icon: HomeIcon },
    { href: "/search", label: "Keşfet", Icon: SearchIcon },
    ...(username
      ? [
          { href: "/notifications", label: "Bildirimler", Icon: BellIcon, badge: unread.notifications },
          { href: "/messages", label: "Mesajlar", Icon: MailIcon, badge: unread.messages },
          { href: `/u/${username}`, label: "Profil", Icon: UserIcon },
          { href: "/settings", label: "Ayarlar", Icon: GearIcon },
          ...(isAdmin ? [{ href: "/admin", label: "Yönetim", Icon: ShieldIcon, badge: unread.reports }] : []),
        ]
      : []),
  ];
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  return (
    <>
      {/* Masaüstü / tablet yan menü */}
      <nav className="hidden flex-col gap-1 sm:flex">
        {items.map(({ href, label, Icon, badge }) => (
          <Link key={href} href={href} className="group flex" aria-current={active(href) ? "page" : undefined}>
            <span className={`flex items-center gap-4 rounded-full px-3 py-3 group-hover:bg-hover ${active(href) ? "font-bold" : ""}`}>
              <span className="relative">
                <Icon className="h-7 w-7" filled={active(href)} />
                {!!badge && <Badge n={badge} />}
              </span>
              <span className="hidden pr-4 text-xl xl:inline">{label}</span>
            </span>
          </Link>
        ))}
      </nav>
      {/* Mobil alt menü */}
      {username ? (
        <Link
          href="/compose"
          aria-label="Paylaş"
          className="fixed bottom-20 right-4 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-accent text-3xl text-white shadow-lg sm:hidden"
        >
          +
        </Link>
      ) : (
        <div className="fixed inset-x-0 bottom-14 z-20 flex gap-2 border-t border-line bg-bg p-3 sm:hidden">
          <Link href="/login" className="flex-1 rounded-full border border-line py-2 text-center font-bold">Giriş yap</Link>
          <Link href="/register" className="flex-1 rounded-full bg-accent py-2 text-center font-bold text-white">Kayıt ol</Link>
        </div>
      )}
      <nav className="fixed inset-x-0 bottom-0 z-20 flex justify-around border-t border-line bg-bg/90 py-2 backdrop-blur sm:hidden">
        {items.slice(0, 5).map(({ href, label, Icon, badge }) => (
          <Link key={href} href={href} aria-label={label} className="relative p-2">
            <Icon className="h-6 w-6" filled={active(href)} />
            {!!badge && <Badge n={badge} />}
          </Link>
        ))}
      </nav>
    </>
  );
}

function Badge({ n }: { n: number }) {
  return (
    <span className="absolute -right-1.5 -top-1.5 min-w-[18px] rounded-full bg-accent px-1 text-center text-[11px] font-bold leading-[18px] text-white">
      {n > 99 ? "99+" : n}
    </span>
  );
}
