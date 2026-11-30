# Zümrem

Türkiye'deki **tüm coğrafya bölümlerinin öğrenci ve mezunlarının** buluştuğu, Twitter / Bluesky tarzında bir sosyal paylaşım ve sohbet uygulaması.

> Herhangi bir üniversitenin resmî sitesi değildir; bağımsız bir topluluk projesidir.

Canlı adres: https://zumrem-production.up.railway.app (Railway üzerinde)

Uygulamanın adı ve alt başlığı `src/lib/brand.ts` dosyasından değiştirilebilir.

## Özellikler

- **Hesaplar:** kayıt, giriş ve çıkış (bcrypt ile şifre özeti, httpOnly oturum çerezi). Profil fotoğrafı ve biyografi düzenleme.
- **Gönderiler:** 300 karakterlik metin ve görsel. Yanıtlar, iç içe konuşma zinciri, silme.
- **Etkileşim:** beğeni, yeniden paylaşma ve alıntılama. Hepsi iyimser (optimistic) güncellemeyle anında görünür.
- **Sosyal:** takip etme, takipçi ve takip edilen listeleri, "Kimi takip etmeli" önerileri.
- **Akış:** takip edilenler ve keşfet sekmeleri, "daha fazla göster" ile sayfalama.
- **Keşfet:** gönderi ve kişi arama, #etiket bağlantıları, haftalık gündem.
- **Bildirimler:** beğeni, yanıt, yeniden paylaşım, takip ve @bahsetme. Okunmamış sayısı rozette gösterilir.
- **Mesajlar:** birebir sohbet. Mesajlar Server-Sent Events ile gerçek zamanlı iletilir, okunmamış mesajlar işaretlenir.
- **Arayüz:** mobil uyumlu (alt menü), açık ve koyu tema (sistem tercihine göre).

## Teknoloji

Next.js 15 (App Router, Server Actions), React 19, TypeScript, Tailwind CSS 4, Prisma 6 ve PostgreSQL.

## Kurulum

Gereksinimler: Node.js 20 veya üstü ve PostgreSQL.

```bash
cp .env.example .env          # DATABASE_URL değerini düzenle
npm install
npx prisma migrate deploy     # tabloları oluştur
npm run db:seed               # (isteğe bağlı) demo veri — kullanıcı: ayse / şifre: sifre1234
npm run dev                   # http://localhost:3000
```

Canlıya almak için `npm run build` ve ardından `npm start` çalıştır.

## Proje yapısı

```
prisma/schema.prisma        Veri modeli (User, Post, Like, Follow, Conversation, Message, Notification)
src/app/actions.ts          Tüm sunucu işlemleri (giriş, gönderi, beğeni, takip, mesaj…)
src/app/(main)/             Yan menülü sayfalar: akış, profil, gönderi, keşfet, bildirimler, mesajlar, ayarlar
src/app/(auth)/             Giriş ve kayıt sayfaları
src/app/api/                Görsel sunumu ve sohbet için SSE akışı
src/components/             Arayüz bileşenleri
src/lib/                    Veritabanı, oturum, sorgular, olay yolu
```

## Canlıya almadan önce

- **Görseller** şu an sunucu diskinde (`UPLOAD_DIR`) tutuluyor. Vercel gibi sunucusuz ortamlarda S3, R2 ya da Supabase Storage gibi bir nesne depolamaya taşınmalı.
- **Gerçek zamanlı sohbet** tek bir sunucu süreci içinde çalışan bir olay yoluyla yapılıyor (`src/lib/events.ts`). Birden fazla sunucuya ölçeklerken Redis pub/sub ile değiştirilmeli.
- Henüz yok: hız sınırlama (rate limit), e-posta doğrulama ve şifre sıfırlama, engelleme, şikâyet ve moderasyon.
