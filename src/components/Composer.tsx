"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createPost, type FormState } from "@/app/actions";
import { Avatar } from "./Avatar";
import { ImageIcon } from "./icons";
import { postLimitFor } from "@/lib/limits";


export function Composer({
  me,
  parentId,
  quoteId,
  placeholder = "Neler oluyor?",
  autoFocus,
  redirectTo,
  children,
}: {
  me: { displayName: string; username: string; avatarUrl: string | null; isAdmin?: boolean };
  parentId?: string;
  quoteId?: string;
  placeholder?: string;
  autoFocus?: boolean;
  redirectTo?: string;
  children?: React.ReactNode;
}) {
  const [state, action, pending] = useActionState<FormState, FormData>(createPost, undefined);
  const [text, setText] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  useEffect(() => {
    if (state?.ok) {
      formRef.current?.reset();
      setText("");
      setPreview(null);
      if (redirectTo) router.push(redirectTo);
    }
  }, [state, redirectTo, router]);

  const max = postLimitFor(me);
  const left = max - text.length;
  const showCounter = text.length > 0 && left < 100;
  return (
    <form ref={formRef} action={action} className="flex gap-3 border-b border-line px-4 py-3">
      <Avatar user={me} size={44} />
      <div className="min-w-0 flex-1">
        {parentId && <input type="hidden" name="parentId" value={parentId} />}
        {quoteId && <input type="hidden" name="quoteId" value={quoteId} />}
        <textarea
          name="content"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) formRef.current?.requestSubmit();
          }}
          placeholder={placeholder}
          autoFocus={autoFocus}
          rows={Math.min(Math.max(text.split("\n").length, 2), 15)}
          className="w-full resize-none bg-transparent py-2 text-lg outline-none placeholder:text-muted"
          maxLength={max + 50}
          aria-label="Gönderi metni"
        />
        {preview && (
          <div className="relative mb-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="" className="max-h-80 rounded-2xl border border-line object-cover" />
            <button
              type="button"
              onClick={() => {
                setPreview(null);
                if (fileRef.current) fileRef.current.value = "";
              }}
              className="absolute left-2 top-2 rounded-full bg-black/70 px-2.5 py-1 text-sm text-white"
              aria-label="Görseli kaldır"
            >
              ✕
            </button>
          </div>
        )}
        {children}
        {state?.error && <p className="mb-2 text-sm text-red-500">{state.error}</p>}
        <div className="flex items-center justify-between border-t border-line pt-2">
          <label className="cursor-pointer rounded-full p-2 text-accent hover:bg-accent/10" title="Görsel ekle">
            <ImageIcon />
            <input
              ref={fileRef}
              type="file"
              name="image"
              accept="image/jpeg,image/png,image/gif,image/webp"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0];
                setPreview(f ? URL.createObjectURL(f) : null);
              }}
            />
          </label>
          <div className="flex items-center gap-3">
            {showCounter && (
              <span className={`text-sm tabular-nums ${left < 0 ? "text-red-500" : left < 20 ? "text-amber-500" : "text-muted"}`}>
                {left}
              </span>
            )}
            <button
              disabled={pending || left < 0 || (!text.trim() && !preview)}
              className="rounded-full bg-accent px-5 py-2 font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {pending ? "Paylaşılıyor…" : parentId ? "Yanıtla" : "Paylaş"}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
