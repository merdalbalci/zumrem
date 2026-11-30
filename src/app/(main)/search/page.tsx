import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { paginate } from "@/lib/posts";
import { hiddenUserIds } from "@/lib/blocks";
import { PageHeader, Tabs } from "@/components/PageHeader";
import { PostList } from "@/components/PostList";
import { UserRow } from "@/components/UserRow";
import Link from "next/link";

export const metadata = { title: "Keşfet" };

async function trendingTags() {
  const since = new Date(Date.now() - 7 * 86400_000);
  const posts = await db.post.findMany({
    where: { createdAt: { gte: since }, content: { contains: "#" } },
    select: { content: true },
    take: 1000,
  });
  const counts = new Map<string, number>();
  for (const p of posts)
    for (const m of p.content.matchAll(/#([\p{L}\p{N}_]+)/gu)) {
      const t = m[1].toLocaleLowerCase("tr-TR");
      counts.set(t, (counts.get(t) ?? 0) + 1);
    }
  return [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
}

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string; type?: string }> }) {
  const { q = "", type = "posts" } = await searchParams;
  const query = q.trim();
  const me = await getCurrentUser();
  const viewerId = me?.id ?? null;
  const enc = encodeURIComponent(query);

  let body: React.ReactNode;
  if (!query) {
    const tags = await trendingTags();
    body = (
      <section>
        <h2 className="px-4 py-3 text-xl font-bold">Gündem</h2>
        {tags.length === 0 && <p className="px-4 pb-6 text-muted">Bu hafta henüz etiket kullanılmadı.</p>}
        {tags.map(([tag, n], i) => (
          <Link key={tag} href={`/search?q=${encodeURIComponent("#" + tag)}`} className="block px-4 py-3 hover:bg-hover">
            <p className="text-xs text-muted">{i + 1} · Gündemde</p>
            <p className="font-bold">#{tag}</p>
            <p className="text-xs text-muted">{n} gönderi</p>
          </Link>
        ))}
      </section>
    );
  } else if (type === "people") {
    const hidden = await hiddenUserIds(viewerId);
    const users = await db.user.findMany({
      where: {
        suspendedAt: null,
        id: { notIn: hidden },
        OR: [
          { username: { contains: query.replace(/^@/, ""), mode: "insensitive" } },
          { displayName: { contains: query, mode: "insensitive" } },
        ],
      },
      take: 50,
    });
    const myFollowing = me
      ? new Set((await db.follow.findMany({ where: { followerId: me.id }, select: { followingId: true } })).map((f) => f.followingId))
      : new Set<string>();
    body = users.length ? (
      users.map((u) => <UserRow key={u.id} user={u} me={viewerId} following={myFollowing.has(u.id)} />)
    ) : (
      <p className="px-6 py-12 text-center text-muted">&quot;{query}&quot; için kişi bulunamadı.</p>
    );
  } else {
    const page = await paginate({ content: { contains: query, mode: "insensitive" } }, viewerId);
    body = (
      <PostList
        initial={page.items}
        nextCursor={page.nextCursor}
        source={{ kind: "search", q: query }}
        viewerId={viewerId}
        empty={`"${query}" için sonuç bulunamadı.`}
      />
    );
  }

  return (
    <>
      <PageHeader title="Keşfet">
        <form action="/search" className="px-4 pb-3">
          <input
            name="q"
            defaultValue={query}
            placeholder="Gönderi, #etiket veya kişi ara"
            className="w-full rounded-full border border-transparent bg-card px-5 py-2.5 outline-none focus:border-accent"
          />
          {type === "people" && <input type="hidden" name="type" value="people" />}
        </form>
        {query && (
          <Tabs
            tabs={[
              { href: `/search?q=${enc}`, label: "Gönderiler", active: type !== "people" },
              { href: `/search?q=${enc}&type=people`, label: "Kişiler", active: type === "people" },
            ]}
          />
        )}
      </PageHeader>
      {body}
    </>
  );
}
