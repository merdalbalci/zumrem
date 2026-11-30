import "server-only";
import { db } from "./db";
import { isBlockedEither } from "./blocks";

/**
 * `sender` kullanıcısı `recipientId` kişisine mesaj atabilir mi?
 * Engel varsa asla; yoksa alıcının gizlilik ayarına bakılır (yöneticiler ayarı aşabilir).
 * İzin varsa null, yoksa kullanıcıya gösterilecek açıklamayı döner.
 */
export async function messageBlockReason(sender: { id: string; isAdmin: boolean }, recipientId: string): Promise<string | null> {
  if (sender.id === recipientId) return null;
  if (await isBlockedEither(sender.id, recipientId)) return "Bu kişiyle mesajlaşamazsın.";
  const recipient = await db.user.findUnique({ where: { id: recipientId }, select: { dmPolicy: true, suspendedAt: true } });
  if (!recipient || recipient.suspendedAt) return "Bu kullanıcıya ulaşılamıyor.";
  if (sender.isAdmin || recipient.dmPolicy === "EVERYONE") return null;
  if (recipient.dmPolicy === "NOBODY") return "Bu kullanıcı mesaj almıyor.";
  const followsSender = await db.follow.count({ where: { followerId: recipientId, followingId: sender.id } });
  return followsSender ? null : "Bu kullanıcı yalnızca takip ettiği kişilerden mesaj alıyor.";
}
