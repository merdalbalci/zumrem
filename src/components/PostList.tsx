"use client";

import { useEffect, useState, useTransition } from "react";
import type { PostWithMeta } from "@/lib/posts";
import { loadMorePosts } from "@/app/actions";
import { PostCard } from "./PostCard";

type Source = Parameters<typeof loadMorePosts>[0];

export function PostList({
  initial,
  nextCursor: initialCursor,
  source,
  viewerId,
  empty,
}: {
  initial: PostWithMeta[];
  nextCursor: string | null;
  source: Source;
  viewerId: string | null;
  empty: React.ReactNode;
}) {
  const [extra, setExtra] = useState<PostWithMeta[]>([]);
  const [cursor, setCursor] = useState(initialCursor);
  const [pending, start] = useTransition();

  // Sunucudan gelen ilk sayfa yenilendiğinde (ör. yeni gönderi) ek sayfaları sıfırla.
  useEffect(() => {
    setExtra([]);
    setCursor(initialCursor);
  }, [initial, initialCursor]);

  const posts = [...initial, ...extra];
  if (!posts.length) return empty ? <div className="px-6 py-12 text-center text-muted">{empty}</div> : null;
  return (
    <div>
      {posts.map((p) => (
        <PostCard key={p.id} post={p} viewerId={viewerId} />
      ))}
      {cursor && (
        <button
          onClick={() =>
            start(async () => {
              const res = await loadMorePosts(source, cursor);
              setExtra((e) => [...e, ...res.items]);
              setCursor(res.nextCursor);
            })
          }
          disabled={pending}
          className="w-full py-4 text-accent hover:bg-hover disabled:opacity-60"
        >
          {pending ? "Yükleniyor…" : "Daha fazla göster"}
        </button>
      )}
    </div>
  );
}
