import "server-only";
import { db } from "./db";

/** Görüntüleyenin göremeyeceği kullanıcılar: onun engelledikleri ve onu engelleyenler. */
export async function hiddenUserIds(viewerId: string | null): Promise<string[]> {
  if (!viewerId) return [];
  const rows = await db.block.findMany({
    where: { OR: [{ blockerId: viewerId }, { blockedId: viewerId }] },
    select: { blockerId: true, blockedId: true },
  });
  return [...new Set(rows.map((r) => (r.blockerId === viewerId ? r.blockedId : r.blockerId)))];
}

/** İki kullanıcıdan biri diğerini engellemiş mi? */
export async function isBlockedEither(a: string, b: string) {
  const n = await db.block.count({
    where: { OR: [{ blockerId: a, blockedId: b }, { blockerId: b, blockedId: a }] },
  });
  return n > 0;
}
