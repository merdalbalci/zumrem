"use client";

import { useActionState } from "react";
import { login, register, type FormState } from "@/app/actions";

const field = "w-full rounded-lg border border-line bg-transparent px-3 py-3 outline-none focus:border-accent";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const [state, action, pending] = useActionState<FormState, FormData>(mode === "login" ? login : register, undefined);
  return (
    <form action={action} className="flex flex-col gap-3">
      {mode === "register" ? (
        <>
          <input name="displayName" placeholder="Görünen ad" required maxLength={50} className={field} autoComplete="name" />
          <input name="username" placeholder="Kullanıcı adı" required pattern="[A-Za-z0-9_]{3,20}" title="3-20 karakter: harf, rakam, _" className={field} autoComplete="username" />
          <input name="email" type="email" placeholder="E-posta" required className={field} autoComplete="email" />
          <input name="password" type="password" placeholder="Şifre (en az 8 karakter)" required minLength={8} className={field} autoComplete="new-password" />
        </>
      ) : (
        <>
          <input name="identifier" placeholder="Kullanıcı adı veya e-posta" required className={field} autoComplete="username" />
          <input name="password" type="password" placeholder="Şifre" required className={field} autoComplete="current-password" />
        </>
      )}
      {state?.error && <p className="text-sm text-red-500" role="alert">{state.error}</p>}
      <button disabled={pending} className="mt-2 rounded-full bg-fg py-3 font-bold text-bg disabled:opacity-50">
        {pending ? "Lütfen bekle…" : mode === "login" ? "Giriş yap" : "Hesap oluştur"}
      </button>
    </form>
  );
}
