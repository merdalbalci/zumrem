import Link from "next/link";
import { BackIcon } from "./icons";

export function PageHeader({ title, subtitle, back, children }: { title: string; subtitle?: string; back?: string; children?: React.ReactNode }) {
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-bg/80 backdrop-blur">
      <div className="flex items-center gap-6 px-4 py-2.5">
        {back && (
          <Link href={back} className="-ml-2 rounded-full p-2 hover:bg-hover" aria-label="Geri">
            <BackIcon />
          </Link>
        )}
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold">{title}</h1>
          {subtitle && <p className="truncate text-sm text-muted">{subtitle}</p>}
        </div>
      </div>
      {children}
    </header>
  );
}

export function Tabs({ tabs }: { tabs: { href: string; label: string; active: boolean }[] }) {
  return (
    <nav className="flex">
      {tabs.map((t) => (
        <Link key={t.href} href={t.href} className="flex flex-1 justify-center hover:bg-hover">
          <span className={`relative py-3.5 text-[15px] ${t.active ? "font-bold" : "text-muted"}`}>
            {t.label}
            {t.active && <span className="absolute inset-x-0 bottom-0 h-1 rounded-full bg-accent" />}
          </span>
        </Link>
      ))}
    </nav>
  );
}
