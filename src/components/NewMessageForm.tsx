"use client";

import { useActionState } from "react";
import { startConversationByUsername, type FormState } from "@/app/actions";

export function NewMessageForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(startConversationByUsername, undefined);
  return (
    <form action={action} className="border-b border-line px-4 py-3">
      <div className="flex gap-2">
        <input
          name="username"
          placeholder="Yeni mesaj: @kullaniciadi"
          className="min-w-0 flex-1 rounded-full border border-transparent bg-card px-4 py-2 outline-none focus:border-accent"
        />
        <button disabled={pending} className="rounded-full bg-accent px-4 font-semibold text-white disabled:opacity-50">
          Başlat
        </button>
      </div>
      {state?.error && <p className="mt-2 text-sm text-red-500">{state.error}</p>}
    </form>
  );
}
