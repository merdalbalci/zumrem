import { notFound } from "next/navigation";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { postInclude, visibleTo, type PostWithMeta } from "@/lib/posts";
import { PostCard } from "@/components/PostCard";
import { Composer } from "@/components/Composer";
import { PageHeader } from "@/components/PageHeader";

export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await getCurrentUser();
  const viewerId = me?.id ?? null;
  const vis = await visibleTo(viewerId);
  const post = await db.post.findFirst({ where: { AND: [{ id }, vis] }, include: postInclude(viewerId) });
  if (!post) notFound();

  // Üst gönderi zinciri (en fazla 10 seviye)
  const ancestors: PostWithMeta[] = [];
  let parentId = post.parentId;
  while (parentId && ancestors.length < 10) {
    const p = await db.post.findFirst({ where: { AND: [{ id: parentId }, vis] }, include: postInclude(viewerId) });
    if (!p) break;
    ancestors.unshift(p);
    parentId = p.parentId;
  }
  const replies = await db.post.findMany({
    where: { AND: [{ parentId: id }, vis] },
    include: postInclude(viewerId),
    orderBy: { createdAt: "asc" },
    take: 200,
  });

  return (
    <>
      <PageHeader title="Gönderi" back="/" />
      {ancestors.map((p) => (
        <PostCard key={p.id} post={p} viewerId={viewerId} />
      ))}
      <PostCard post={post} viewerId={viewerId} highlight />
      <p className="border-b border-line px-4 py-3 text-sm text-muted">
        {post.createdAt.toLocaleString("tr-TR", { dateStyle: "long", timeStyle: "short" })}
      </p>
      <div id="reply">
        {me ? (
          <Composer me={me} parentId={post.id} placeholder={`@${post.author.username} kullanıcısına yanıt ver`} />
        ) : (
          <p className="border-b border-line px-4 py-4 text-muted">
            Yanıt vermek için <Link href="/login" className="text-accent hover:underline">giriş yap</Link>.
          </p>
        )}
      </div>
      {replies.map((r) => (
        <PostCard key={r.id} post={r} viewerId={viewerId} />
      ))}
    </>
  );
}
