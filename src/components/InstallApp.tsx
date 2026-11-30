"use client";

import { useEffect, useState } from "react";

type BIP = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };
type Platform = "ios" | "android" | "mac-safari" | "desktop";

function detect(): Platform {
  const ua = navigator.userAgent;
  const iPadOS = navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1;
  if (/iPhone|iPad|iPod/.test(ua) || iPadOS) return "ios";
  if (/Android/.test(ua)) return "android";
  if (/Macintosh/.test(ua) && /Safari/.test(ua) && !/Chrome|Chromium|Edg/.test(ua)) return "mac-safari";
  return "desktop";
}

const GUIDES: Record<Platform, { title: string; steps: string[] }> = {
  ios: {
    title: "iPhone ve iPad (Safari)",
    steps: [
      "Bu sayfayı Safari ile aç (Chrome'da da aynı menü vardır).",
      "Alttaki (iPad'de üstteki) Paylaş düğmesine dokun: içinden yukarı ok çıkan kare ⬆️.",
      "Listeyi aşağı kaydırıp “Ana Ekrana Ekle” seçeneğine dokun.",
      "Sağ üstteki “Ekle” düğmesine dokun. Zümrem simgesi ana ekranında belirir.",
    ],
  },
  android: {
    title: "Android telefon ve tablet (Chrome)",
    steps: [
      "Yukarıdaki “Zümrem'i yükle” düğmesi görünüyorsa ona dokunman yeterli.",
      "Görünmüyorsa Chrome'un sağ üstündeki ⋮ menüsüne dokun.",
      "“Uygulamayı yükle” ya da “Ana ekrana ekle” seçeneğine dokun.",
      "“Yükle” ile onayla. Zümrem simgesi ana ekrana ve uygulama listesine eklenir.",
    ],
  },
  "mac-safari": {
    title: "Mac (Safari)",
    steps: [
      "Üst menüden Dosya → “Dock'a Ekle” seçeneğine tıkla.",
      "“Ekle” ile onayla. Zümrem, Dock'ta ayrı bir uygulama olarak açılır.",
    ],
  },
  desktop: {
    title: "Windows, Mac ve Linux (Chrome ya da Edge)",
    steps: [
      "Yukarıdaki “Zümrem'i yükle” düğmesi görünüyorsa ona tıklaman yeterli.",
      "Görünmüyorsa adres çubuğunun sağındaki yükle simgesine (ekran ve aşağı ok) tıkla.",
      "Ya da Chrome menüsü ⋮ → “Yayınla, kaydet ve paylaş” → “Sayfayı uygulama olarak yükle” (Edge'de: ⋯ → Uygulamalar → “Bu siteyi uygulama olarak yükle”).",
      "Kurulunca Zümrem, Başlat menüsünde / masaüstünde kendi simgesiyle, ayrı bir pencerede açılır.",
    ],
  },
};

export function InstallApp() {
  const [platform, setPlatform] = useState<Platform | null>(null);
  const [installed, setInstalled] = useState(false);
  const [prompt, setPrompt] = useState<BIP | null>(null);

  useEffect(() => {
    setPlatform(detect());
    setInstalled(window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as BIP);
    };
    const onInstalled = () => {
      setInstalled(true);
      setPrompt(null);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const order: Platform[] = platform ? [platform, ...(Object.keys(GUIDES) as Platform[]).filter((p) => p !== platform)] : [];

  return (
    <div className="px-4 py-5">
      <div className="flex items-center gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/icons/icon-192.png" alt="" className="h-16 w-16 rounded-2xl shadow" />
        <div>
          <p className="text-lg font-bold">Zümrem&apos;i cihazına yükle</p>
          <p className="text-sm text-muted">Ana ekranında simgesiyle durur, tam ekran bir uygulama gibi açılır. Ücretsiz, mağaza gerekmez.</p>
        </div>
      </div>

      {installed ? (
        <p className="mt-5 rounded-xl bg-emerald-500/10 px-4 py-3 font-semibold text-emerald-600">✓ Zümrem bu cihazda uygulama olarak açık.</p>
      ) : prompt ? (
        <button
          onClick={async () => {
            await prompt.prompt();
            const { outcome } = await prompt.userChoice;
            if (outcome === "accepted") setInstalled(true);
            setPrompt(null);
          }}
          className="mt-5 w-full rounded-full bg-accent py-3 text-lg font-bold text-white hover:opacity-90"
        >
          Zümrem&apos;i yükle
        </button>
      ) : null}

      {order.map((p, i) => (
        <details key={p} open={i === 0} className="mt-5 rounded-xl border border-line">
          <summary className="cursor-pointer px-4 py-3 font-semibold">
            {GUIDES[p].title} {i === 0 && <span className="ml-1 rounded bg-accent/15 px-1.5 text-xs text-accent">senin cihazın</span>}
          </summary>
          <ol className="list-decimal space-y-2 px-4 pb-4 pl-9 text-[15px]">
            {GUIDES[p].steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </details>
      ))}

      <p className="mt-6 text-sm text-muted">
        Kurduktan sonra güncellemeler kendiliğinden gelir; yeniden yüklemen gerekmez. Kaldırmak istersen simgeye basılı tutup &ldquo;Kaldır&rdquo; demen yeterli.
      </p>
    </div>
  );
}
