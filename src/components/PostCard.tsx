"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useOptimistic, useTransition, useState } from "react";
import type { PostWithMeta } from "@/lib/posts";
import { deletePost, toggleLike, toggleRepost } from "@/app/actions";
import { timeAgo } from "@/lib/format";
import { Avatar } from "./Avatar";
import { RichText } from "./RichText";
import { HeartIcon, QuoteIcon, ReplyIcon, RepostIcon, TrashIcon } from "./icons";

type Inner = Omit<PostWithMeta, "repostOf">;

export function PostCard({ post, viewerId, highlight }: { post: PostWithMeta; viewerId: string | null; highlight?: boolean }) {
  const isPureRepost = post.repostOf && !post.content && !post.imageUrl;
  const main: Inner = isPureRepost ? post.repostOf! : post;
  const quoted = !isPureRepost ? post.repostOf : null;
  const router = useRouter();

  return (
    <article
      onClick={(e) => {
        if ((e.target as HTMLElement).closest("a,button,img[data-zoom]") || window.getSelection()?.toString()) return;
        router.push(`/post/${main.id}`);
      }}
      className={`cursor-pointer border-b border-line px-4 py-3 transition-colors hover:bg-hover ${highlight ? "bg-hover/50" : ""}`}
    >
      {isPureRepost && (
        <div className="mb-1 ml-7 flex items-center gap-2 text-xs font-medium text-muted">
          <RepostIcon className="h-3.5 w-3.5" />
          <Link href={`/u/${post.author.username}`} className="hover:underline">
            {post.author.id === viewerId ? "Sen" : post.author.displayName} yeniden paylaştı
          </Link>
        </div>
      )}
      <div className="flex gap-3">
        <Link href={`/u/${main.author.username}`} className="shrink-0">
          <Avatar user={main.author} size={44} />
        </Link>
        <div className="min-w-0 flex-1">
          <Header post={main} />
          {main.parent && (
            <div className="text-sm text-muted">
              Yanıt:{" "}
              <Link href={`/u/${main.parent.author.username}`} className="text-accent hover:underline">
                @{main.parent.author.username}
              </Link>
            </div>
          )}
          <Body post={main} full={highlight} />
          {quoted && <QuotedPost post={quoted} />}
          <Actions post={main} viewerId={viewerId} />
        </div>
      </div>
    </article>
  );
}

function Header({ post }: { post: Inner }) {
  return (
    <div className="flex items-baseline gap-1 text-[15px]">
      <Link href={`/u/${post.author.username}`} className="truncate font-semibold hover:underline">
        {post.author.displayName}
      </Link>
      <span className="truncate text-muted">@{post.author.username}</span>
      <span className="text-muted">·</span>
      <time className="shrink-0 text-muted" dateTime={new Date(post.createdAt).toISOString()} title={new Date(post.createdAt).toLocaleString("tr-TR")}>
        {timeAgo(post.createdAt)}
      </time>
    </div>
  );
}

const PREVIEW = 600;

function Body({ post, full }: { post: Inner; full?: boolean }) {
  const long = !full && post.content.length > PREVIEW;
  const text = long ? post.content.slice(0, PREVIEW).replace(/\s+\S*$/, "") + "…" : post.content;
  return (
    <>
      {post.content && (
        <div className="mt-0.5 text-[15px] leading-relaxed">
          <RichText text={text} />
          {long && (
            <Link href={`/post/${post.id}`} className="text-accent hover:underline">
              Devamını oku
            </Link>
          )}
        </div>
      )}
      {post.imageUrl && (
        <a href={post.imageUrl} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={post.imageUrl} alt="" data-zoom className="mt-2 max-h-[480px] w-full rounded-2xl border border-line object-cover" />
        </a>
      )}
    </>
  );
}

function QuotedPost({ post }: { post: Inner }) {
  return (
    <Link href={`/post/${post.id}`} className="mt-2 block rounded-2xl border border-line p-3 hover:bg-hover">
      <div className="flex items-center gap-2">
        <Avatar user={post.author} size={20} />
        <Header post={post} />
      </div>
      <Body post={post} />
    </Link>
  );
}

function Actions({ post, viewerId }: { post: Inner; viewerId: string | null }) {
  const router = useRouter();
  const [, start] = useTransition();
  const [deleted, setDeleted] = useState(false);
  const [like, setLike] = useOptimistic(
    { on: post.likes.length > 0, n: post._count.likes },
    (s) => ({ on: !s.on, n: s.n + (s.on ? -1 : 1) }),
  );
  const [rp, setRp] = useOptimistic(
    { on: post.reposts.length > 0, n: post._count.reposts },
    (s) => ({ on: !s.on, n: s.n + (s.on ? -1 : 1) }),
  );
  const guard = (fn: () => void) => () => (viewerId ? fn() : router.push("/login"));
  if (deleted) return <p className="mt-2 text-sm text-muted">Gönderi silindi.</p>;

  const btn = "group flex items-center gap-1.5 rounded-full text-sm text-muted transition-colors";
  return (
    <div className="mt-2 flex max-w-md items-center justify-between pr-4">
      <Link href={`/post/${post.id}#reply`} className={`${btn} hover:text-accent`} aria-label="Yanıtla">
        <span className="rounded-full p-1.5 group-hover:bg-accent/10"><ReplyIcon className="h-[18px] w-[18px]" /></span>
        {post._count.replies || ""}
      </Link>
      <button
        type="button"
        onClick={guard(() => start(async () => { setRp(null); await toggleRepost(post.id); }))}
        className={`${btn} hover:text-emerald-500 ${rp.on ? "text-emerald-500" : ""}`}
        aria-label="Yeniden paylaş"
        aria-pressed={rp.on}
      >
        <span className="rounded-full p-1.5 group-hover:bg-emerald-500/10"><RepostIcon className="h-[18px] w-[18px]" /></span>
        {rp.n || ""}
      </button>
      <Link href={viewerId ? `/compose?quote=${post.id}` : "/login"} className={`${btn} hover:text-accent`} aria-label="Alıntıla">
        <span className="rounded-full p-1.5 group-hover:bg-accent/10"><QuoteIcon className="h-[18px] w-[18px]" /></span>
      </Link>
      <button
        type="button"
        onClick={guard(() => start(async () => { setLike(null); await toggleLike(post.id); }))}
        className={`${btn} hover:text-pink-500 ${like.on ? "text-pink-500" : ""}`}
        aria-label="Beğen"
        aria-pressed={like.on}
      >
        <span className="rounded-full p-1.5 group-hover:bg-pink-500/10"><HeartIcon filled={like.on} className="h-[18px] w-[18px]" /></span>
        {like.n || ""}
      </button>
      {post.author.id === viewerId ? (
        <button
          type="button"
          onClick={() => {
            if (!confirm("Bu gönderi silinsin mi?")) return;
            setDeleted(true);
            start(() => deletePost(post.id));
          }}
          className={`${btn} hover:text-red-500`}
          aria-label="Sil"
        >
          <span className="rounded-full p-1.5 group-hover:bg-red-500/10"><TrashIcon className="h-[18px] w-[18px]" /></span>
        </button>
      ) : (
        <span className="w-8" />
      )}
    </div>
  );
}
