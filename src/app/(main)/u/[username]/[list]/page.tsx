import { notFound } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader, Tabs } from "@/components/PageHeader";
import { UserRow } from "@/components/UserRow";

export default async function FollowListPage({ params }: { params: Promise<{ username: string; list: string }> }) {
  const { username, list } = await params;
  if (list !== "followers" && list !== "following") notFound();
  const me = await getCurrentUser();
  const user = await db.user.findUnique({ where: { username: username.toLowerCase() } });
  if (!user) notFound();

  const rows =
    list === "followers"
      ? (await db.follow.findMany({ where: { followingId: user.id }, include: { follower: true }, orderBy: { createdAt: "desc" }, take: 200 })).map((f) => f.follower)
      : (await db.follow.findMany({ where: { followerId: user.id }, include: { following: true }, orderBy: { createdAt: "desc" }, take: 200 })).map((f) => f.following);
  const myFollowing = me
    ? new Set((await db.follow.findMany({ where: { followerId: me.id }, select: { followingId: true } })).map((f) => f.followingId))
    : new Set<string>();
  const base = `/u/${user.username}`;

  return (
    <>
      <PageHeader title={user.displayName} subtitle={`@${user.username}`} back={base}>
        <Tabs
          tabs={[
            { href: `${base}/followers`, label: "Takipçiler", active: list === "followers" },
            { href: `${base}/following`, label: "Takip edilenler", active: list === "following" },
          ]}
        />
      </PageHeader>
      {rows.length === 0 && <p className="px-6 py-12 text-center text-muted">Burada henüz kimse yok.</p>}
      {rows.map((u) => (
        <UserRow key={u.id} user={u} me={me?.id ?? null} following={myFollowing.has(u.id)} />
      ))}
    </>
  );
}
