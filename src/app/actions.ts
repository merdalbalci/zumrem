"use server";

import bcrypt from "bcryptjs";
import { z } from "zod";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { NotificationType } from "@prisma/client";
import { db } from "@/lib/db";
import { createSession, destroySession, getCurrentUser, requireUser } from "@/lib/auth";
import { extractMentions, getFeed, paginate, type PostWithMeta } from "@/lib/posts";
import { saveImage } from "@/lib/uploads";
import { bus } from "@/lib/events";
import { postLimitFor } from "@/lib/limits";

export type FormState = { error?: string; ok?: boolean } | undefined;


async function notify(type: NotificationType, userId: string, actorId: string, postId?: string) {
  if (userId === actorId) return;
  await db.notification.create({ data: { type, userId, actorId, postId } });
}

// ---------- Kimlik doğrulama ----------

const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,20}$/, "Kullanıcı adı 3-20 karakter olmalı; harf, rakam ve _ içerebilir."),
  displayName: z.string().trim().min(1, "Görünen ad gerekli.").max(50),
  email: z.string().trim().toLowerCase().email("Geçerli bir e-posta girin."),
  password: z.string().min(8, "Şifre en az 8 karakter olmalı."),
});

export async function register(_: FormState, form: FormData): Promise<FormState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  const { username, displayName, email, password } = parsed.data;
  const exists = await db.user.findFirst({ where: { OR: [{ username }, { email }] } });
  if (exists) return { error: exists.username === username ? "Bu kullanıcı adı alınmış." : "Bu e-posta zaten kayıtlı." };
  // Siteye kayıt olan ilk kişi yönetici olur.
  const isFirstUser = (await db.user.count()) === 0;
  const user = await db.user.create({
    data: { username, displayName, email, passwordHash: await bcrypt.hash(password, 10), isAdmin: isFirstUser },
  });
  await createSession(user.id);
  redirect("/");
}

export async function login(_: FormState, form: FormData): Promise<FormState> {
  const id = String(form.get("identifier") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  const user = await db.user.findFirst({ where: { OR: [{ username: id }, { email: id }] } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return { error: "Kullanıcı adı/e-posta veya şifre hatalı." };
  }
  await createSession(user.id);
  redirect("/");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}

// ---------- Gönderiler ----------

export async function createPost(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireUser();
  const content = String(form.get("content") ?? "").trim();
  const parentId = (form.get("parentId") as string) || null;
  const quoteId = (form.get("quoteId") as string) || null;
  const limit = postLimitFor(me);
  if (content.length > limit) return { error: `Gönderi en fazla ${limit} karakter olabilir.` };

  let imageUrl: string | null;
  try {
    imageUrl = await saveImage(form.get("image"));
  } catch (e) {
    return { error: (e as Error).message };
  }
  if (!content && !imageUrl) return { error: "Boş gönderi paylaşılamaz." };

  const parent = parentId ? await db.post.findUnique({ where: { id: parentId } }) : null;
  if (parentId && !parent) return { error: "Yanıtlanan gönderi bulunamadı." };
  const quoted = quoteId ? await db.post.findUnique({ where: { id: quoteId } }) : null;

  const post = await db.post.create({
    data: { authorId: me.id, content, imageUrl, parentId, repostOfId: quoted?.id ?? null },
  });

  if (parent) await notify("REPLY", parent.authorId, me.id, post.id);
  if (quoted) await notify("REPOST", quoted.authorId, me.id, post.id);
  const mentions = extractMentions(content).filter((u) => u !== me.username);
  if (mentions.length) {
    const users = await db.user.findMany({ where: { username: { in: mentions } }, select: { id: true } });
    for (const u of users) await notify("MENTION", u.id, me.id, post.id);
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function deletePost(postId: string) {
  const me = await requireUser();
  await db.post.deleteMany({ where: { id: postId, authorId: me.id } });
  revalidatePath("/", "layout");
}

export async function toggleLike(postId: string) {
  const me = await requireUser();
  const key = { userId_postId: { userId: me.id, postId } };
  const existing = await db.like.findUnique({ where: key });
  if (existing) {
    await db.like.delete({ where: key });
  } else {
    const post = await db.post.findUnique({ where: { id: postId }, select: { authorId: true } });
    if (!post) return;
    await db.like.create({ data: { userId: me.id, postId } });
    await notify("LIKE", post.authorId, me.id, postId);
  }
  revalidatePath("/", "layout");
}

export async function toggleRepost(postId: string) {
  const me = await requireUser();
  const existing = await db.post.findFirst({ where: { authorId: me.id, repostOfId: postId, content: "", imageUrl: null } });
  if (existing) {
    await db.post.delete({ where: { id: existing.id } });
  } else {
    const post = await db.post.findUnique({ where: { id: postId }, select: { authorId: true } });
    if (!post) return;
    await db.post.create({ data: { authorId: me.id, repostOfId: postId } });
    await notify("REPOST", post.authorId, me.id, postId);
  }
  revalidatePath("/", "layout");
}

export async function loadMorePosts(
  source: { kind: "feed"; mode: "following" | "all" } | { kind: "user"; userId: string } | { kind: "search"; q: string },
  cursor: string,
): Promise<{ items: PostWithMeta[]; nextCursor: string | null }> {
  const me = await getCurrentUser();
  const viewerId = me?.id ?? null;
  if (source.kind === "feed") return getFeed({ viewerId, mode: source.mode, cursor });
  if (source.kind === "user") return paginate({ authorId: source.userId, parentId: null, pinnedAt: null }, viewerId, cursor);
  return paginate({ content: { contains: source.q, mode: "insensitive" } }, viewerId, cursor);
}

// ---------- Takip ----------

export async function toggleFollow(userId: string) {
  const me = await requireUser();
  if (userId === me.id) return;
  const key = { followerId_followingId: { followerId: me.id, followingId: userId } };
  const existing = await db.follow.findUnique({ where: key });
  if (existing) {
    await db.follow.delete({ where: key });
  } else {
    await db.follow.create({ data: { followerId: me.id, followingId: userId } });
    await notify("FOLLOW", userId, me.id);
  }
  revalidatePath("/", "layout");
}

// ---------- Profil ----------

const profileSchema = z.object({
  displayName: z.string().trim().min(1, "Görünen ad gerekli.").max(50),
  bio: z.string().trim().max(160, "Biyografi en fazla 160 karakter olabilir."),
});

export async function updateProfile(_: FormState, form: FormData): Promise<FormState> {
  const me = await requireUser();
  const parsed = profileSchema.safeParse({ displayName: form.get("displayName"), bio: form.get("bio") ?? "" });
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  let avatarUrl: string | null;
  let bannerUrl: string | null;
  try {
    avatarUrl = await saveImage(form.get("avatar"));
    bannerUrl = await saveImage(form.get("banner"));
  } catch (e) {
    return { error: (e as Error).message };
  }
  const removeBanner = form.get("removeBanner") === "1";
  await db.user.update({
    where: { id: me.id },
    data: {
      ...parsed.data,
      ...(avatarUrl ? { avatarUrl } : {}),
      ...(bannerUrl ? { bannerUrl } : removeBanner ? { bannerUrl: null } : {}),
    },
  });
  revalidatePath("/", "layout");
  return { ok: true };
}

// ---------- Mesajlaşma ----------

export async function startConversation(userId: string) {
  const me = await requireUser();
  if (userId === me.id) redirect("/messages");
  const existing = await db.conversation.findFirst({
    where: {
      AND: [{ members: { some: { userId: me.id } } }, { members: { some: { userId } } }],
      members: { every: { userId: { in: [me.id, userId] } } },
    },
  });
  const convo =
    existing ??
    (await db.conversation.create({
      data: { members: { create: [{ userId: me.id }, { userId }] } },
    }));
  redirect(`/messages/${convo.id}`);
}

export async function sendMessage(conversationId: string, content: string) {
  const me = await requireUser();
  const text = content.trim().slice(0, 2000);
  if (!text) return null;
  const member = await db.conversationMember.findUnique({
    where: { conversationId_userId: { conversationId, userId: me.id } },
  });
  if (!member) throw new Error("Bu sohbete erişiminiz yok.");
  const [message] = await db.$transaction([
    db.message.create({ data: { conversationId, senderId: me.id, content: text } }),
    db.conversation.update({ where: { id: conversationId }, data: { updatedAt: new Date() } }),
    db.conversationMember.update({
      where: { conversationId_userId: { conversationId, userId: me.id } },
      data: { lastReadAt: new Date() },
    }),
  ]);
  const payload = { id: message.id, senderId: me.id, content: message.content, createdAt: message.createdAt.toISOString(), editedAt: null };
  bus.emit(`convo:${conversationId}`, payload);
  return payload;
}

export async function markConversationRead(conversationId: string) {
  const me = await requireUser();
  await db.conversationMember.updateMany({
    where: { conversationId, userId: me.id },
    data: { lastReadAt: new Date() },
  });
}

export async function startConversationByUsername(_: FormState, form: FormData): Promise<FormState> {
  await requireUser();
  const username = String(form.get("username") ?? "").trim().replace(/^@/, "").toLowerCase();
  const user = username ? await db.user.findUnique({ where: { username }, select: { id: true } }) : null;
  if (!user) return { error: "Kullanıcı bulunamadı." };
  await startConversation(user.id);
}

// ---------- Düzenleme ve sabitleme ----------

export async function editPost(
  postId: string,
  content: string,
): Promise<{ error?: string; content?: string; editedAt?: string }> {
  const me = await requireUser();
  const text = content.trim();
  const post = await db.post.findUnique({ where: { id: postId } });
  if (!post || post.authorId !== me.id) return { error: "Bu gönderiyi düzenleyemezsin." };
  if (post.repostOfId && !post.content && !post.imageUrl) return { error: "Yeniden paylaşımlar düzenlenemez." };
  if (!text && !post.imageUrl) return { error: "Gönderi boş olamaz." };
  const limit = postLimitFor(me);
  if (text.length > limit) return { error: `Gönderi en fazla ${limit} karakter olabilir.` };
  const updated = await db.post.update({ where: { id: postId }, data: { content: text, editedAt: new Date() } });
  revalidatePath("/", "layout");
  return { content: updated.content, editedAt: updated.editedAt!.toISOString() };
}

/** Gönderiyi yazarın profilinde sabitler ya da sabitlemeyi kaldırır (bir kişinin tek sabit gönderisi olur). */
export async function togglePin(postId: string) {
  const me = await requireUser();
  const post = await db.post.findUnique({ where: { id: postId } });
  if (!post || post.authorId !== me.id || post.parentId) return;
  if (post.pinnedAt) {
    await db.post.update({ where: { id: postId }, data: { pinnedAt: null } });
  } else {
    await db.$transaction([
      db.post.updateMany({ where: { authorId: me.id, pinnedAt: { not: null } }, data: { pinnedAt: null } }),
      db.post.update({ where: { id: postId }, data: { pinnedAt: new Date() } }),
    ]);
  }
  revalidatePath("/", "layout");
}

/** Yönetici: gönderiyi herkesin ana sayfasının en üstüne sabitler (aynı anda tek duyuru). */
export async function toggleSitePin(postId: string) {
  const me = await requireUser();
  if (!me.isAdmin) return;
  const post = await db.post.findUnique({ where: { id: postId } });
  if (!post) return;
  if (post.sitePinnedAt) {
    await db.post.update({ where: { id: postId }, data: { sitePinnedAt: null } });
  } else {
    await db.$transaction([
      db.post.updateMany({ where: { sitePinnedAt: { not: null } }, data: { sitePinnedAt: null } }),
      db.post.update({ where: { id: postId }, data: { sitePinnedAt: new Date() } }),
    ]);
  }
  revalidatePath("/", "layout");
}

export async function editMessage(messageId: string, content: string) {
  const me = await requireUser();
  const text = content.trim().slice(0, 2000);
  if (!text) return null;
  const msg = await db.message.findUnique({ where: { id: messageId } });
  if (!msg || msg.senderId !== me.id) throw new Error("Bu mesajı düzenleyemezsin.");
  const updated = await db.message.update({ where: { id: messageId }, data: { content: text, editedAt: new Date() } });
  const payload = { type: "edit" as const, id: updated.id, content: updated.content, editedAt: updated.editedAt!.toISOString() };
  bus.emit(`convo:${msg.conversationId}`, payload);
  return payload;
}
