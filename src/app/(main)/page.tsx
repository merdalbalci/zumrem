import { getCurrentUser } from "@/lib/auth";
import { getFeed, postInclude, visibleTo } from "@/lib/posts";
import { db } from "@/lib/db";
import { PostCard } from "@/components/PostCard";
import { Composer } from "@/components/Composer";
import { PostList } from "@/components/PostList";
import { PageHeader, Tabs } from "@/components/PageHeader";

export default async function Home({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const me = await getCurrentUser();
  const { tab } = await searchParams;
  const mode = me && tab !== "all" ? "following" : "all";
  const [feed, announcement] = await Promise.all([
    getFeed({ viewerId: me?.id ?? null, mode }),
    visibleTo(me?.id ?? null).then((vis) =>
      db.post.findFirst({ where: { AND: [{ sitePinnedAt: { not: null } }, vis] }, include: postInclude(me?.id ?? null) }),
    ),
  ]);

  return (
    <>
      <PageHeader title="Ana Sayfa">
        {me && (
          <Tabs
            tabs={[
              { href: "/", label: "Takip edilenler", active: mode === "following" },
              { href: "/?tab=all", label: "Keşfet", active: mode === "all" },
            ]}
          />
        )}
      </PageHeader>
      {me && <Composer me={me} />}
      {announcement && <PostCard post={announcement} viewerId={me?.id ?? null} pinLabel="site" />}
      <PostList
        initial={feed.items}
        nextCursor={feed.nextCursor}
        source={{ kind: "feed", mode }}
        viewerId={me?.id ?? null}
        empty={
          mode === "following" ? (
            <>
              <p className="text-xl font-bold text-fg">Akışın henüz boş</p>
              <p className="mt-1">İlk gönderini paylaş ya da Keşfet sekmesinden takip edecek kişiler bul.</p>
            </>
          ) : (
            "Henüz hiç gönderi yok."
          )
        }
      />
    </>
  );
}
