"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { startConversation, toggleBlock } from "@/app/actions";
import { MailIcon, MoreIcon } from "./icons";
import { ReportDialog } from "./ReportDialog";

export function ProfileActions({
  userId,
  username,
  canMessage,
  blocked,
}: {
  userId: string;
  username: string;
  canMessage: boolean;
  blocked: boolean; // ben onu engelledim mi?
}) {
  const [open, setOpen] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const item = "flex w-full items-center gap-3 px-4 py-2.5 text-left text-[15px] hover:bg-hover";
  return (
    <>
      <div ref={ref} className="relative">
        <button
          onClick={() => setOpen((o) => !o)}
          className="rounded-full border border-line p-2.5 hover:bg-hover"
          aria-label="Diğer seçenekler"
          aria-expanded={open}
        >
          <MoreIcon />
        </button>
        {open && (
          <div role="menu" className="absolute right-0 top-12 z-30 w-60 overflow-hidden rounded-xl border border-line bg-bg py-1 shadow-xl">
            <button
              className={item}
              onClick={() => {
                setOpen(false);
                if (blocked || confirm(`@${username} engellensin mi? Birbirinizin gönderilerini göremez, mesajlaşamaz ve takip edemezsiniz.`))
                  start(() => toggleBlock(userId));
              }}
            >
              {blocked ? `@${username} engelini kaldır` : `@${username} kullanıcısını engelle`}
            </button>
            <button
              className={`${item} text-red-500`}
              onClick={() => {
                setOpen(false);
                setReporting(true);
              }}
            >
              @{username} kullanıcısını şikâyet et
            </button>
          </div>
        )}
      </div>
      {!blocked && (
        <button
          disabled={pending}
          onClick={() =>
            start(async () => {
              setError(null);
              if (!canMessage) return setError("Bu kullanıcı şu an mesaj almıyor.");
              const res = await startConversation(userId);
              if (res?.error) setError(res.error);
            })
          }
          className={`rounded-full border border-line p-2.5 hover:bg-hover ${canMessage ? "" : "opacity-50"}`}
          aria-label="Mesaj gönder"
          title={canMessage ? "Mesaj gönder" : "Bu kullanıcı şu an mesaj almıyor"}
        >
          <MailIcon />
        </button>
      )}
      {error && (
        <p className="absolute right-4 top-full mt-1 rounded-lg bg-fg px-3 py-1.5 text-sm text-bg shadow" role="alert" onClick={() => setError(null)}>
          {error}
        </p>
      )}
      {reporting && <ReportDialog userId={userId} username={username} onClose={() => setReporting(false)} />}
    </>
  );
}
