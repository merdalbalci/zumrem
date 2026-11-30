import { getCurrentUser } from "@/lib/auth";
import { getFeed } from "@/lib/posts";
import { Composer } from "@/components/Composer";
import { PostList } from "@/components/PostList";
import { PageHeader, Tabs } from "@/components/PageHeader";

export default async function Home({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const me = await getCurrentUser();
  const { tab } = await searchParams;
  const mode = me && tab !== "all" ? "following" : "all";
  const feed = await getFeed({ viewerId: me?.id ?? null, mode });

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
