// Demo verisi: npm run db:seed  (tüm demo kullanıcıların şifresi: sifre1234)
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();
const hash = await bcrypt.hash("sifre1234", 10);

const users = [
  { username: "ayse", displayName: "Ayşe Yılmaz", bio: "Yazılımcı · kahve · #açıkkaynak" },
  { username: "mehmet", displayName: "Mehmet Kaya", bio: "Fotoğraf ve doğa yürüyüşleri 📷" },
  { username: "zeynep", displayName: "Zeynep Demir", bio: "Tasarımcı. Renkler ve tipografi." },
  { username: "can", displayName: "Can Öztürk", bio: "Futbol, müzik, bir de kod." },
];

const created = {};
for (const u of users) {
  created[u.username] = await db.user.upsert({
    where: { username: u.username },
    update: {},
    create: { ...u, email: `${u.username}@example.com`, passwordHash: hash },
  });
}
const id = (n) => created[n].id;

const follows = [["ayse", "mehmet"], ["ayse", "zeynep"], ["mehmet", "ayse"], ["zeynep", "ayse"], ["can", "ayse"], ["can", "zeynep"]];
for (const [a, b] of follows)
  await db.follow.upsert({
    where: { followerId_followingId: { followerId: id(a), followingId: id(b) } },
    update: {},
    create: { followerId: id(a), followingId: id(b) },
  });

if ((await db.post.count()) === 0) {
  const ago = (min) => new Date(Date.now() - min * 60_000);
  const p1 = await db.post.create({ data: { authorId: id("ayse"), content: "Merhaba Zümrem! İlk gönderim 👋 #merhaba", createdAt: ago(300) } });
  const p2 = await db.post.create({ data: { authorId: id("mehmet"), content: "Bu sabah Belgrad Ormanı'nda arazi çalışması yaptık. Sonbahar renkleri muhteşem 🍂 #coğrafya", createdAt: ago(240) } });
  await db.post.create({ data: { authorId: id("zeynep"), content: "Yeni bir tipografi projesine başladım. Fikirlerinizi bekliyorum @ayse @can #tasarım", createdAt: ago(180) } });
  await db.post.create({ data: { authorId: id("can"), content: "Hoş geldin @ayse! 🎉", parentId: p1.id, createdAt: ago(170) } });
  await db.post.create({ data: { authorId: id("ayse"), content: "Bugün Next.js ile küçük bir proje bitirdim. #açıkkaynak #merhaba", createdAt: ago(60) } });
  await db.post.create({ data: { authorId: id("zeynep"), repostOfId: p2.id, createdAt: ago(30) } });
  for (const u of ["mehmet", "zeynep", "can"]) await db.like.create({ data: { userId: id(u), postId: p1.id } });
}
console.log("Demo verisi hazır. Giriş: ayse / sifre1234");
await db.$disconnect();
