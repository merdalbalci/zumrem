"use client";

import { useState, useTransition } from "react";
import { reportContent } from "@/app/actions";
import { REPORT_REASONS } from "@/lib/reports";

export function ReportDialog({
  userId,
  postId,
  username,
  onClose,
}: {
  userId: string;
  postId?: string;
  username: string;
  onClose: () => void;
}) {
  const [reason, setReason] = useState<string>("");
  const [note, setNote] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4"
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Şikâyet et"
    >
      <div className="w-full max-w-md rounded-t-2xl bg-bg p-5 shadow-2xl sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
        {done ? (
          <>
            <h2 className="text-xl font-bold">Teşekkürler</h2>
            <p className="mt-2 text-muted">Şikâyetin yöneticiye iletildi. Gerekirse işlem yapılacak.</p>
            <button onClick={onClose} className="mt-5 w-full rounded-full bg-fg py-2.5 font-bold text-bg">
              Tamam
            </button>
          </>
        ) : (
          <>
            <h2 className="text-xl font-bold">{postId ? "Gönderiyi şikâyet et" : `@${username} kullanıcısını şikâyet et`}</h2>
            <p className="mt-1 text-sm text-muted">Neden şikâyet ediyorsun?</p>
            <div className="mt-4 flex flex-col gap-1">
              {REPORT_REASONS.map((r) => (
                <label key={r} className="flex cursor-pointer items-center gap-3 rounded-lg px-2 py-2 hover:bg-hover">
                  <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} className="h-4 w-4 accent-[var(--accent)]" />
                  {r}
                </label>
              ))}
            </div>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={500}
              rows={2}
              placeholder="Eklemek istediğin bir not (isteğe bağlı)"
              className="mt-3 w-full resize-none rounded-lg border border-line bg-transparent p-2.5 text-sm outline-none focus:border-accent"
            />
            {error && <p className="mt-2 text-sm text-red-500">{error}</p>}
            <div className="mt-4 flex gap-2">
              <button onClick={onClose} className="flex-1 rounded-full border border-line py-2.5 font-semibold hover:bg-hover">
                Vazgeç
              </button>
              <button
                disabled={!reason || pending}
                onClick={() =>
                  start(async () => {
                    const res = await reportContent({ userId, postId, reason, note });
                    if (res?.error) setError(res.error);
                    else setDone(true);
                  })
                }
                className="flex-1 rounded-full bg-red-500 py-2.5 font-bold text-white disabled:opacity-50"
              >
                {pending ? "Gönderiliyor…" : "Şikâyet et"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
