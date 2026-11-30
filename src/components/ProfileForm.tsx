"use client";

import { useActionState, useRef, useState } from "react";
import { updateProfile, type FormState } from "@/app/actions";
import { Avatar } from "./Avatar";
import { ImageIcon } from "./icons";

const ACCEPT = "image/jpeg,image/png,image/gif,image/webp";

export function ProfileForm({
  me,
}: {
  me: {
    displayName: string;
    username: string;
    bio: string;
    avatarUrl: string | null;
    bannerUrl: string | null;
    university: string;
    gradYear: number | null;
    location: string;
  };
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateProfile, undefined);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [bannerPreview, setBannerPreview] = useState<string | null>(null);
  const [removeBanner, setRemoveBanner] = useState(false);
  const bannerInput = useRef<HTMLInputElement>(null);
  const field = "w-full rounded-lg border border-line bg-transparent px-3 py-2.5 outline-none focus:border-accent";

  const banner = removeBanner ? null : bannerPreview ?? me.bannerUrl;

  return (
    <form action={action} className="flex flex-col">
      {/* Kapak fotoğrafı */}
      <label className="group relative block h-36 cursor-pointer overflow-hidden bg-gradient-to-br from-accent/60 to-fuchsia-500/50 sm:h-44">
        {banner && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={banner} alt="" className="h-full w-full object-cover" />
        )}
        <span className="absolute inset-0 flex items-center justify-center bg-black/30 opacity-90 transition-opacity group-hover:bg-black/40">
          <span className="flex items-center gap-2 rounded-full bg-black/60 px-4 py-2 text-sm font-semibold text-white">
            <ImageIcon className="h-5 w-5" /> {banner ? "Kapak fotoğrafını değiştir" : "Kapak fotoğrafı ekle"}
          </span>
        </span>
        <input
          ref={bannerInput}
          type="file"
          name="banner"
          accept={ACCEPT}
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            setBannerPreview(f ? URL.createObjectURL(f) : null);
            if (f) setRemoveBanner(false);
          }}
        />
      </label>
      <input type="hidden" name="removeBanner" value={removeBanner ? "1" : ""} />

      <div className="flex flex-col gap-5 px-4 pb-4">
        <div className="-mt-11 flex items-end justify-between">
          {/* Profil fotoğrafı */}
          <label className="group relative w-fit cursor-pointer rounded-full border-4 border-bg" title="Profil fotoğrafını değiştir">
            <Avatar user={{ ...me, avatarUrl: avatarPreview ?? me.avatarUrl }} size={88} />
            <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/40 text-white opacity-80 group-hover:opacity-100">
              <ImageIcon className="h-6 w-6" />
            </span>
            <input
              type="file"
              name="avatar"
              accept={ACCEPT}
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                setAvatarPreview(f ? URL.createObjectURL(f) : null);
              }}
            />
          </label>
          {(me.bannerUrl || bannerPreview) && !removeBanner && (
            <button
              type="button"
              onClick={() => {
                setRemoveBanner(true);
                setBannerPreview(null);
                if (bannerInput.current) bannerInput.current.value = "";
              }}
              className="mb-1 rounded-full border border-line px-3 py-1.5 text-sm font-semibold hover:bg-hover"
            >
              Kapağı kaldır
            </button>
          )}
        </div>
        <p className="-mt-3 text-sm text-muted">
          Fotoğraflara dokunarak değiştirebilirsin. Kapak için yatay (örneğin 1500×500) bir fotoğraf en iyi sonucu verir; en fazla 5 MB.
        </p>
        <label className="flex flex-col gap-1">
          <span className="text-sm text-muted">Görünen ad</span>
          <input name="displayName" defaultValue={me.displayName} maxLength={50} required className={field} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm text-muted">Biyografi</span>
          <textarea name="bio" defaultValue={me.bio} maxLength={160} rows={3} className={`${field} resize-none`} />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm text-muted">Üniversite ve bölüm</span>
          <input name="university" defaultValue={me.university} maxLength={100} placeholder="ör. Ankara Üniversitesi Coğrafya" className={field} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="flex flex-col gap-1">
            <span className="text-sm text-muted">Mezuniyet yılı</span>
            <input name="gradYear" defaultValue={me.gradYear ?? ""} inputMode="numeric" maxLength={4} placeholder="ör. 2015" className={field} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="text-sm text-muted">Konum</span>
            <input name="location" defaultValue={me.location} maxLength={60} placeholder="ör. İzmir" className={field} />
          </label>
        </div>
        <p className="-mt-2 text-xs text-muted">Öğrenciysen beklenen mezuniyet yılını yazabilirsin. Bu alanlar profilinde görünür ve boş bırakılabilir.</p>
        {state?.error && <p className="text-sm text-red-500">{state.error}</p>}
        {state?.ok && <p className="text-sm text-emerald-500">Profil güncellendi.</p>}
        <button disabled={pending} className="self-end rounded-full bg-fg px-6 py-2 font-bold text-bg disabled:opacity-50">
          {pending ? "Kaydediliyor…" : "Kaydet"}
        </button>
      </div>
    </form>
  );
}
