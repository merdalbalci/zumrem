import { notFound } from "next/navigation";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PageHeader } from "@/components/PageHeader";
import { ChatRoom } from "@/components/ChatRoom";
import { Avatar } from "@/components/Avatar";

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await requireUser();
  const convo = await db.conversation.findFirst({
    where: { id, members: { some: { userId: me.id } } },
    include: { members: { include: { user: { select: { id: true, username: true, displayName: true, avatarUrl: true } } } } },
  });
  if (!convo) notFound();
  const other = convo.members.find((m) => m.userId !== me.id)?.user ?? me;
  const messages = await db.message.findMany({
    where: { conversationId: id },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  await db.conversationMember.update({
    where: { conversationId_userId: { conversationId: id, userId: me.id } },
    data: { lastReadAt: new Date() },
  });

  return (
    <div className="flex h-[calc(100dvh-4rem)] flex-col sm:h-dvh">
      <PageHeader title={other.displayName} subtitle={`@${other.username}`} back="/messages" />
      <ChatRoom
        conversationId={id}
        meId={me.id}
        initial={messages.reverse().map((m) => ({ id: m.id, senderId: m.senderId, content: m.content, createdAt: m.createdAt.toISOString(), editedAt: m.editedAt?.toISOString() ?? null }))}
        header={
          <Link href={`/u/${other.username}`} className="flex flex-col items-center gap-1 border-b border-line py-6 hover:bg-hover">
            <Avatar user={other} size={64} />
            <span className="font-bold">{other.displayName}</span>
            <span className="text-sm text-muted">@{other.username}</span>
          </Link>
        }
      />
    </div>
  );
}
