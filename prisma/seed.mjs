// Demo verisi: npm run db:seed  (tüm demo kullanıcıların şifresi: sifre1234)
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const db = new PrismaClient();
const hash = await bcrypt.hash("sifre1234", 10);

const users = [
  { username: "ayse", displayName: "Ayşe Yılmaz", bio: "Coğrafya 3. sınıf · CBS ve haritacılık meraklısı 🗺️" },
  { username: "mehmet", displayName: "Mehmet Kaya", bio: "Fiziki coğrafya · arazi çalışmaları · fotoğraf 📷" },
  { username: "zeynep", displayName: "Zeynep Demir", bio: "Coğrafya öğretmeni · 2015 mezunu" },
  { username: "can", displayName: "Can Öztürk", bio: "Beşeri coğrafya yüksek lisans · şehir ve göç çalışmaları" },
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
  const p1 = await db.post.create({ data: { authorId: id("ayse"), content: "Merhaba Zümrem! Coğrafyacılar sonunda bir arada 👋 #merhaba", createdAt: ago(300) } });
  const p2 = await db.post.create({ data: { authorId: id("mehmet"), content: "Bu hafta sonu Kapadokya'da arazi çalışmasındaydık. Peribacalarının oluşumunu yerinde görmek bambaşka 🏜️ #jeomorfoloji #arazi", createdAt: ago(240) } });
  await db.post.create({ data: { authorId: id("zeynep"), content: "KPSS coğrafya için çalışan arkadaşlara kaynak önerisi olan var mı? @ayse @can #kpss", createdAt: ago(180) } });
  await db.post.create({ data: { authorId: id("can"), content: "Hoş geldin @ayse! 🎉", parentId: p1.id, createdAt: ago(170) } });
  await db.post.create({ data: { authorId: id("ayse"), content: "QGIS ile ilk tematik haritamı bitirdim: İstanbul'da ilçelere göre nüfus yoğunluğu. #CBS #harita", createdAt: ago(60) } });
  await db.post.create({ data: { authorId: id("zeynep"), repostOfId: p2.id, createdAt: ago(30) } });
  for (const u of ["mehmet", "zeynep", "can"]) await db.like.create({ data: { userId: id(u), postId: p1.id } });
}
console.log("Demo verisi hazır. Giriş: ayse / sifre1234");
await db.$disconnect();
