import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/PageHeader";
import { Avatar } from "@/components/Avatar";
import { PrivacyForm, UnblockButton } from "@/components/SettingsForms";

export const metadata = { title: "Gizlilik ve engellenenler" };

export default async function PrivacySettingsPage() {
  const me = await requireUser();
  const blocks = await db.block.findMany({
    where: { blockerId: me.id },
    include: { blocked: { select: { id: true, username: true, displayName: true, avatarUrl: true } } },
    orderBy: { createdAt: "desc" },
  });
  return (
    <>
      <PageHeader title="Gizlilik ve engellenenler" back="/settings" />
      <PrivacyForm dmPolicy={me.dmPolicy} />
      <section className="px-4 py-5">
        <h2 className="text-lg font-bold">Engellenen hesaplar</h2>
        <p className="mt-0.5 text-sm text-muted">
          Engellediğin kişiler gönderilerini göremez, seni takip edemez ve sana mesaj atamaz. Bir kişiyi engellemek için profilindeki ya da
          gönderisindeki ⋯ menüsünü kullan.
        </p>
        {blocks.length === 0 ? (
          <p className="mt-4 text-muted">Engellediğin kimse yok.</p>
        ) : (
          <ul className="mt-3">
            {blocks.map(({ blocked: u }) => (
              <li key={u.id} className="flex items-center gap-3 py-2.5">
                <Link href={`/u/${u.username}`} className="flex min-w-0 flex-1 items-center gap-3">
                  <Avatar user={u} size={40} />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{u.displayName}</span>
                    <span className="block truncate text-sm text-muted">@{u.username}</span>
                  </span>
                </Link>
                <UnblockButton userId={u.id} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
