"use client";

import { useActionState, useState } from "react";
import { updateProfile, type FormState } from "@/app/actions";
import { Avatar } from "./Avatar";

export function ProfileForm({ me }: { me: { displayName: string; username: string; bio: string; avatarUrl: string | null } }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateProfile, undefined);
  const [preview, setPreview] = useState<string | null>(null);
  const field = "w-full rounded-lg border border-line bg-transparent px-3 py-2.5 outline-none focus:border-accent";
  return (
    <form action={action} className="flex flex-col gap-5 p-4">
      <label className="flex w-fit cursor-pointer items-center gap-4">
        <Avatar user={{ ...me, avatarUrl: preview ?? me.avatarUrl }} size={88} />
        <span className="font-semibold text-accent">Profil fotoğrafını değiştir</span>
        <input
          type="file"
          name="avatar"
          accept="image/jpeg,image/png,image/gif,image/webp"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            setPreview(f ? URL.createObjectURL(f) : null);
          }}
        />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm text-muted">Görünen ad</span>
        <input name="displayName" defaultValue={me.displayName} maxLength={50} required className={field} />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm text-muted">Biyografi</span>
        <textarea name="bio" defaultValue={me.bio} maxLength={160} rows={3} className={`${field} resize-none`} />
      </label>
      {state?.error && <p className="text-sm text-red-500">{state.error}</p>}
      {state?.ok && <p className="text-sm text-emerald-500">Profil güncellendi.</p>}
      <button disabled={pending} className="self-end rounded-full bg-fg px-6 py-2 font-bold text-bg disabled:opacity-50">
        {pending ? "Kaydediliyor…" : "Kaydet"}
      </button>
    </form>
  );
}
