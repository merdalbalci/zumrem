import "server-only";
import { Prisma } from "@prisma/client";
import { db } from "./db";

export const PAGE_SIZE = 20;

const authorSelect = { id: true, username: true, displayName: true, avatarUrl: true } as const;

function basePostInclude(viewerId: string | null) {
  return {
    author: { select: authorSelect },
    _count: { select: { likes: true, replies: true, reposts: true } },
    likes: { where: { userId: viewerId ?? "__none__" }, select: { userId: true } },
    reposts: { where: { authorId: viewerId ?? "__none__", content: "" }, select: { id: true } },
    parent: { select: { id: true, author: { select: { username: true } } } },
  } satisfies Prisma.PostInclude;
}

export function postInclude(viewerId: string | null) {
  return {
    ...basePostInclude(viewerId),
    repostOf: { include: basePostInclude(viewerId) },
  } satisfies Prisma.PostInclude;
}

export type PostWithMeta = Prisma.PostGetPayload<{ include: ReturnType<typeof postInclude> }>;

export async function getFeed(opts: {
  viewerId: string | null;
  mode: "following" | "all";
  cursor?: string;
}) {
  let where: Prisma.PostWhereInput = { parentId: null, sitePinnedAt: null };
  if (opts.mode === "following" && opts.viewerId) {
    const follows = await db.follow.findMany({
      where: { followerId: opts.viewerId },
      select: { followingId: true },
    });
    where = { ...where, authorId: { in: [opts.viewerId, ...follows.map((f) => f.followingId)] } };
  }
  return paginate(where, opts.viewerId, opts.cursor);
}

export async function paginate(where: Prisma.PostWhereInput, viewerId: string | null, cursor?: string) {
  const posts = await db.post.findMany({
    where,
    include: postInclude(viewerId),
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: PAGE_SIZE + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 1 } : {}),
  });
  const hasMore = posts.length > PAGE_SIZE;
  const items = posts.slice(0, PAGE_SIZE);
  return { items, nextCursor: hasMore ? items[items.length - 1].id : null };
}

export function extractMentions(text: string) {
  return [...new Set([...text.matchAll(/(?:^|[^\w])@([a-zA-Z0-9_]{3,20})/g)].map((m) => m[1].toLowerCase()))];
}
