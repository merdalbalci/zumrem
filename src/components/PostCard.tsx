"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import type { PostWithMeta } from "@/lib/posts";
import { deletePost, editPost, toggleBlock, toggleLike, togglePin, toggleRepost, toggleSitePin } from "@/app/actions";
import { ReportDialog } from "./ReportDialog";
import { timeAgo } from "@/lib/format";
import { postLimitFor } from "@/lib/limits";
import { Avatar } from "./Avatar";
import { RichText } from "./RichText";
import { useViewer } from "./Viewer";
import { HeartIcon, MoreIcon, PinIcon, QuoteIcon, ReplyIcon, RepostIcon, TrashIcon } from "./icons";

type Inner = Omit<PostWithMeta, "repostOf">;

export function PostCard({
  post,
  viewerId,
  highlight,
  pinLabel,
}: {
  post: PostWithMeta;
  viewerId: string | null;
  highlight?: boolean;
  /** Kartın üstünde "Sabitlenmiş" etiketi gösterilsin mi? */
  pinLabel?: "profile" | "site";
}) {
  const isPureRepost = post.repostOf && !post.content && !post.imageUrl;
  const main: Inner = isPureRepost ? post.repostOf! : post;
  const quoted = !isPureRepost ? post.repostOf : null;
  const router = useRouter();

  // Düzenleme sonrası anında güncellenen yerel kopya
  const [content, setContent] = useState(main.content);
  const [editedAt, setEditedAt] = useState<Date | string | null>(main.editedAt);
  const [editing, setEditing] = useState(false);
  const [deleted, setDeleted] = useState(false);
  useEffect(() => {
    setContent(main.content);
    setEditedAt(main.editedAt);
  }, [main.content, main.editedAt]);

  if (deleted) return <p className="border-b border-line px-4 py-3 text-sm text-muted">Gönderi silindi.</p>;
  const shown = { ...main, content, editedAt } as Inner;

  return (
    <article
      onClick={(e) => {
        if (editing) return;
        if ((e.target as HTMLElement).closest("a,button,textarea,img[data-zoom],[role=menu]") || window.getSelection()?.toString()) return;
        router.push(`/post/${main.id}`);
      }}
      className={`border-b border-line px-4 py-3 transition-colors ${editing ? "" : "cursor-pointer hover:bg-hover"} ${highlight ? "bg-hover/50" : ""}`}
    >
      {pinLabel && (
        <div className="mb-1 ml-7 flex items-center gap-2 text-xs font-semibold text-muted">
          <PinIcon filled className="h-3.5 w-3.5" />
          {pinLabel === "site" ? "Sabitlenmiş duyuru" : "Sabitlenmiş"}
        </div>
      )}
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
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <Header post={shown} />
            </div>
            <PostMenu
              post={main}
              onEdit={() => setEditing(true)}
              onDelete={() => {
                setDeleted(true);
                deletePost(main.id);
              }}
            />
          </div>
          {main.parent && (
            <div className="text-sm text-muted">
              Yanıt:{" "}
              <Link href={`/u/${main.parent.author.username}`} className="text-accent hover:underline">
                @{main.parent.author.username}
              </Link>
            </div>
          )}
          {editing ? (
            <EditBox
              post={shown}
              onCancel={() => setEditing(false)}
              onSaved={(c, at) => {
                setContent(c);
                setEditedAt(at);
                setEditing(false);
              }}
            />
          ) : (
            <Body post={shown} full={highlight} />
          )}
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
      {post.editedAt && (
        <span className="shrink-0 text-xs text-muted" title={`Düzenlendi: ${new Date(post.editedAt).toLocaleString("tr-TR")}`}>
          · düzenlendi
        </span>
      )}
    </div>
  );
}

function PostMenu({ post, onEdit, onDelete }: { post: Inner; onEdit: () => void; onDelete: () => void }) {
  const viewer = useViewer();
  const [open, setOpen] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [, start] = useTransition();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const mine = viewer?.id === post.author.id;
  const isAdmin = !!viewer?.isAdmin;
  const isPureRepost = !!post.repostOfId && !post.content && !post.imageUrl;
  if (!viewer) return null;

  const item = "flex w-full items-center gap-3 px-4 py-2.5 text-left text-[15px] hover:bg-hover";
  const run = (fn: () => Promise<unknown>) => () => {
    setOpen(false);
    start(async () => {
      await fn();
    });
  };

  return (
    <div ref={ref} className="relative -mr-2 -mt-1 shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="rounded-full p-1.5 text-muted hover:bg-accent/10 hover:text-accent"
        aria-label="Gönderi seçenekleri"
        aria-expanded={open}
      >
        <MoreIcon className="h-5 w-5" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-8 z-30 w-64 overflow-hidden rounded-xl border border-line bg-bg py-1 shadow-xl">
          {mine && !isPureRepost && (
            <button type="button" className={item} onClick={() => { setOpen(false); onEdit(); }}>
              <QuoteIcon className="h-[18px] w-[18px]" /> Düzenle
            </button>
          )}
          {mine && !post.parentId && !isPureRepost && (
            <button type="button" className={item} onClick={run(() => togglePin(post.id))}>
              <PinIcon className="h-[18px] w-[18px]" /> {post.pinnedAt ? "Profilden sabitlemeyi kaldır" : "Profilimde sabitle"}
            </button>
          )}
          {isAdmin && !post.parentId && (
            <button type="button" className={item} onClick={run(() => toggleSitePin(post.id))}>
              <PinIcon filled className="h-[18px] w-[18px]" /> {post.sitePinnedAt ? "Ana sayfadan kaldır" : "Ana sayfada sabitle (herkes için)"}
            </button>
          )}
          {!mine && (
            <>
              <button
                type="button"
                className={item}
                onClick={() => {
                  setOpen(false);
                  if (confirm(`@${post.author.username} engellensin mi? Birbirinizin gönderilerini göremez, mesajlaşamaz ve takip edemezsiniz.`))
                    start(() => toggleBlock(post.author.id));
                }}
              >
                <span className="w-[18px] text-center">⊘</span> @{post.author.username} kullanıcısını engelle
              </button>
              <button
                type="button"
                className={`${item} text-red-500`}
                onClick={() => {
                  setOpen(false);
                  setReporting(true);
                }}
              >
                <span className="w-[18px] text-center">⚑</span> Gönderiyi şikâyet et
              </button>
            </>
          )}
          {mine && (
            <button
              type="button"
              className={`${item} text-red-500`}
              onClick={() => {
                setOpen(false);
                if (confirm("Bu gönderi silinsin mi?")) onDelete();
              }}
            >
              <TrashIcon className="h-[18px] w-[18px]" /> Sil
            </button>
          )}
        </div>
      )}
      {reporting && (
        <ReportDialog userId={post.author.id} postId={post.id} username={post.author.username} onClose={() => setReporting(false)} />
      )}
    </div>
  );
}

function EditBox({ post, onCancel, onSaved }: { post: Inner; onCancel: () => void; onSaved: (content: string, editedAt: string) => void }) {
  const viewer = useViewer();
  const [text, setText] = useState(post.content);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const max = postLimitFor(viewer);
  const left = max - text.length;

  const save = () =>
    start(async () => {
      setError(null);
      const res = await editPost(post.id, text);
      if (res.error) setError(res.error);
      else onSaved(res.content!, res.editedAt!);
    });

  return (
    <div className="mt-1">
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) save();
          if (e.key === "Escape") onCancel();
        }}
        autoFocus
        rows={Math.min(Math.max(text.split("\n").length + 1, 3), 15)}
        className="w-full resize-none rounded-xl border border-line bg-transparent p-3 text-[15px] leading-relaxed outline-none focus:border-accent"
        aria-label="Gönderiyi düzenle"
      />
      {error && <p className="mt-1 text-sm text-red-500">{error}</p>}
      <div className="mt-2 flex items-center justify-end gap-2">
        {left < 100 && <span className={`mr-auto text-sm tabular-nums ${left < 0 ? "text-red-500" : "text-muted"}`}>{left}</span>}
        <button type="button" onClick={onCancel} className="rounded-full border border-line px-4 py-1.5 text-sm font-semibold hover:bg-hover">
          İptal
        </button>
        <button
          type="button"
          onClick={save}
          disabled={pending || left < 0 || (!text.trim() && !post.imageUrl) || text.trim() === post.content}
          className="rounded-full bg-accent px-4 py-1.5 text-sm font-semibold text-white disabled:opacity-50"
        >
          {pending ? "Kaydediliyor…" : "Kaydet"}
        </button>
      </div>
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
  const [like, setLike] = useOptimistic(
    { on: post.likes.length > 0, n: post._count.likes },
    (s) => ({ on: !s.on, n: s.n + (s.on ? -1 : 1) }),
  );
  const [rp, setRp] = useOptimistic(
    { on: post.reposts.length > 0, n: post._count.reposts },
    (s) => ({ on: !s.on, n: s.n + (s.on ? -1 : 1) }),
  );
  const guard = (fn: () => void) => () => (viewerId ? fn() : router.push("/login"));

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
    </div>
  );
}
