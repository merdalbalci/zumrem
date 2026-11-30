import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { timeAgo } from "@/lib/format";
import { PageHeader } from "@/components/PageHeader";
import { Avatar } from "@/components/Avatar";
import { NewMessageForm } from "@/components/NewMessageForm";

export const metadata = { title: "Mesajlar" };

export default async function MessagesPage() {
  const me = await requireUser();
  const convos = await db.conversation.findMany({
    where: { members: { some: { userId: me.id } } },
    include: {
      members: { include: { user: { select: { id: true, username: true, displayName: true, avatarUrl: true } } } },
      messages: { orderBy: { createdAt: "desc" }, take: 1 },
    },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <>
      <PageHeader title="Mesajlar" />
      <NewMessageForm />
      {convos.length === 0 && (
        <p className="px-6 py-12 text-center text-muted">Henüz sohbetin yok. Bir profilden ✉ simgesine dokunarak ya da yukarıdan kullanıcı adı yazarak başla.</p>
      )}
      {convos.map((c) => {
        const other = c.members.find((m) => m.userId !== me.id)?.user ?? c.members[0].user;
        const mine = c.members.find((m) => m.userId === me.id)!;
        const last = c.messages[0];
        const unread = last && last.senderId !== me.id && last.createdAt > mine.lastReadAt;
        return (
          <Link key={c.id} href={`/messages/${c.id}`} className="flex items-center gap-3 border-b border-line px-4 py-3 hover:bg-hover">
            <Avatar user={other} size={48} />
            <div className="min-w-0 flex-1">
              <p className="flex items-baseline gap-1">
                <span className="truncate font-semibold">{other.displayName}</span>
                <span className="truncate text-sm text-muted">@{other.username}</span>
                {last && <span className="ml-auto shrink-0 text-sm text-muted">{timeAgo(last.createdAt)}</span>}
              </p>
              <p className={`truncate text-sm ${unread ? "font-semibold text-fg" : "text-muted"}`}>
                {last ? `${last.senderId === me.id ? "Sen: " : ""}${last.content}` : "Sohbet başladı"}
              </p>
            </div>
            {unread && <span className="h-2.5 w-2.5 rounded-full bg-accent" aria-label="Okunmamış" />}
          </Link>
        );
      })}
    </>
  );
}
