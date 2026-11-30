import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { timeAgo } from "@/lib/format";
import { PageHeader } from "@/components/PageHeader";
import { Avatar } from "@/components/Avatar";
import { HeartIcon, ReplyIcon, RepostIcon, UserIcon } from "@/components/icons";

export const metadata = { title: "Bildirimler" };

const TEXT = {
  LIKE: "gönderini beğendi",
  REPLY: "gönderine yanıt verdi",
  REPOST: "gönderini yeniden paylaştı",
  FOLLOW: "seni takip etmeye başladı",
  MENTION: "senden bahsetti",
} as const;

const ICON = {
  LIKE: <HeartIcon filled className="h-7 w-7 text-pink-500" />,
  REPLY: <ReplyIcon className="h-7 w-7 text-accent" />,
  REPOST: <RepostIcon className="h-7 w-7 text-emerald-500" />,
  FOLLOW: <UserIcon filled className="h-7 w-7 text-accent" />,
  MENTION: <span className="text-2xl font-bold text-accent">@</span>,
};

export default async function NotificationsPage() {
  const me = await requireUser();
  const items = await db.notification.findMany({
    where: { userId: me.id },
    include: {
      actor: { select: { username: true, displayName: true, avatarUrl: true } },
      post: { select: { id: true, content: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  await db.notification.updateMany({ where: { userId: me.id, read: false }, data: { read: true } });

  return (
    <>
      <PageHeader title="Bildirimler" />
      {items.length === 0 && <p className="px-6 py-12 text-center text-muted">Henüz bildirimin yok.</p>}
      {items.map((n) => (
        <Link
          key={n.id}
          href={n.post ? `/post/${n.post.id}` : `/u/${n.actor.username}`}
          className={`flex gap-3 border-b border-line px-4 py-3 hover:bg-hover ${n.read ? "" : "bg-accent/5"}`}
        >
          <div className="flex w-10 justify-end">{ICON[n.type]}</div>
          <div className="min-w-0 flex-1">
            <Avatar user={n.actor} size={32} />
            <p className="mt-1.5">
              <b>{n.actor.displayName}</b> {TEXT[n.type]} <span className="text-sm text-muted">· {timeAgo(n.createdAt)}</span>
            </p>
            {n.post?.content && <p className="mt-1 line-clamp-3 text-muted">{n.post.content}</p>}
          </div>
        </Link>
      ))}
    </>
  );
}
