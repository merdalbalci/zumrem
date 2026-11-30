import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { paginate, postInclude } from "@/lib/posts";
import { PostCard } from "@/components/PostCard";
import { startConversation } from "@/app/actions";
import { PageHeader, Tabs } from "@/components/PageHeader";
import { PostList } from "@/components/PostList";
import { Avatar } from "@/components/Avatar";
import { FollowButton } from "@/components/FollowButton";
import { RichText } from "@/components/RichText";
import { MailIcon } from "@/components/icons";

type Props = { params: Promise<{ username: string }>; searchParams: Promise<{ tab?: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  const u = await db.user.findUnique({ where: { username: username.toLowerCase() } });
  return { title: u ? `${u.displayName} (@${u.username})` : "Kullanıcı bulunamadı" };
}

export default async function ProfilePage({ params, searchParams }: Props) {
  const { username } = await params;
  const { tab = "posts" } = await searchParams;
  const me = await getCurrentUser();
  const user = await db.user.findUnique({
    where: { username: username.toLowerCase() },
    include: { _count: { select: { followers: true, following: true, posts: { where: { parentId: null } } } } },
  });
  if (!user) notFound();
  const isMe = me?.id === user.id;
  const following = me
    ? !!(await db.follow.findUnique({ where: { followerId_followingId: { followerId: me.id, followingId: user.id } } }))
    : false;
  const followsYou = me && !isMe
    ? !!(await db.follow.findUnique({ where: { followerId_followingId: { followerId: user.id, followingId: me.id } } }))
    : false;

  const viewerId = me?.id ?? null;
  const where =
    tab === "replies"
      ? { authorId: user.id, parentId: { not: null } }
      : tab === "likes"
        ? { likes: { some: { userId: user.id } } }
        : { authorId: user.id, parentId: null, pinnedAt: null };
  const [page, pinned] = await Promise.all([
    paginate(where, viewerId),
    tab === "posts"
      ? db.post.findFirst({ where: { authorId: user.id, pinnedAt: { not: null } }, include: postInclude(viewerId) })
      : null,
  ]);
  const base = `/u/${user.username}`;

  return (
    <>
      <PageHeader title={user.displayName} subtitle={`${user._count.posts} gönderi`} back="/" />
      <div className="h-36 overflow-hidden bg-gradient-to-br from-accent/60 to-fuchsia-500/50 sm:h-48">
        {user.bannerUrl && (
          <a href={user.bannerUrl} target="_blank" rel="noreferrer">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={user.bannerUrl} alt="" className="h-full w-full object-cover" />
          </a>
        )}
      </div>
      <div className="px-4 pb-3">
        <div className="-mt-12 flex items-end justify-between">
          <div className="rounded-full border-4 border-bg">
            <Avatar user={user} size={112} />
          </div>
          <div className="flex gap-2">
            {isMe ? (
              <Link href="/settings" className="rounded-full border border-line px-4 py-2 font-semibold hover:bg-hover">
                Profili düzenle
              </Link>
            ) : (
              <>
                {me && (
                  <form action={startConversation.bind(null, user.id)}>
                    <button className="rounded-full border border-line p-2.5 hover:bg-hover" aria-label="Mesaj gönder" title="Mesaj gönder">
                      <MailIcon />
                    </button>
                  </form>
                )}
                <FollowButton userId={user.id} following={following} loggedIn={!!me} />
              </>
            )}
          </div>
        </div>
        <h2 className="mt-3 text-xl font-extrabold">{user.displayName}</h2>
        <p className="text-muted">
          @{user.username}
          {followsYou && <span className="ml-2 rounded bg-card px-1.5 py-0.5 text-xs">Seni takip ediyor</span>}
        </p>
        {user.bio && <div className="mt-3"><RichText text={user.bio} /></div>}
        <p className="mt-3 text-sm text-muted">
          {user.createdAt.toLocaleDateString("tr-TR", { month: "long", year: "numeric" })} tarihinde katıldı
        </p>
        <div className="mt-2 flex gap-5 text-sm">
          <Link href={`${base}/following`} className="hover:underline">
            <b className="text-fg">{user._count.following}</b> <span className="text-muted">Takip edilen</span>
          </Link>
          <Link href={`${base}/followers`} className="hover:underline">
            <b className="text-fg">{user._count.followers}</b> <span className="text-muted">Takipçi</span>
          </Link>
        </div>
      </div>
      <div className="border-b border-line">
        <Tabs
          tabs={[
            { href: base, label: "Gönderiler", active: tab === "posts" },
            { href: `${base}?tab=replies`, label: "Yanıtlar", active: tab === "replies" },
            { href: `${base}?tab=likes`, label: "Beğeniler", active: tab === "likes" },
          ]}
        />
      </div>
      {pinned && <PostCard post={pinned} viewerId={viewerId} pinLabel="profile" />}
      <PostList
        initial={page.items}
        nextCursor={tab === "posts" ? page.nextCursor : null}
        source={{ kind: "user", userId: user.id }}
        viewerId={viewerId}
        empty={pinned ? null : isMe ? "Henüz burada bir şey yok." : `@${user.username} henüz burada bir şey paylaşmadı.`}
      />
    </>
  );
}
