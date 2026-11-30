import "server-only";
import { db } from "./db";

export async function getUnreadCounts(userId: string, isAdmin = false) {
  const [notifications, memberships, reports] = await Promise.all([
    db.notification.count({ where: { userId, read: false } }),
    db.conversationMember.findMany({
      where: { userId },
      select: {
        lastReadAt: true,
        conversation: {
          select: { messages: { orderBy: { createdAt: "desc" }, take: 1, select: { createdAt: true, senderId: true } } },
        },
      },
    }),
    isAdmin ? db.report.count({ where: { status: "OPEN" } }) : Promise.resolve(0),
  ]);
  const messages = memberships.filter((m) => {
    const last = m.conversation.messages[0];
    return last && last.senderId !== userId && last.createdAt > m.lastReadAt;
  }).length;
  return { notifications, messages, reports };
}
