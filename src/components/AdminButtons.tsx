"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { resolveReport, setAdmin, setSuspended } from "@/app/actions";

function useAct() {
  const [pending, start] = useTransition();
  const router = useRouter();
  const run = (fn: () => Promise<unknown>, ask?: string) => () => {
    if (ask && !confirm(ask)) return;
    start(async () => {
      await fn();
      router.refresh();
    });
  };
  return { pending, run };
}

const b = "rounded-full border border-line px-3 py-1 text-sm font-semibold hover:bg-hover disabled:opacity-50";

export function ReportButtons({ reportId, hasPost, username }: { reportId: string; hasPost: boolean; username: string }) {
  const { pending, run } = useAct();
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <button disabled={pending} className={b} onClick={run(() => resolveReport(reportId, "dismiss"))}>
        Yoksay
      </button>
      {hasPost && (
        <button disabled={pending} className={`${b} text-red-500`} onClick={run(() => resolveReport(reportId, "deletePost"), "Gönderi silinsin mi?")}>
          Gönderiyi sil
        </button>
      )}
      <button
        disabled={pending}
        className={`${b} border-red-500/40 text-red-500`}
        onClick={run(() => resolveReport(reportId, "suspend"), `@${username} askıya alınsın mı? Giriş yapamaz ve gönderileri gizlenir.`)}
      >
        @{username} askıya al
      </button>
    </div>
  );
}

export function MemberButtons({ userId, username, isAdmin, suspended }: { userId: string; username: string; isAdmin: boolean; suspended: boolean }) {
  const { pending, run } = useAct();
  return (
    <div className="flex shrink-0 flex-wrap justify-end gap-2">
      {!isAdmin &&
        (suspended ? (
          <button disabled={pending} className={b} onClick={run(() => setSuspended(userId, false))}>
            Askıyı kaldır
          </button>
        ) : (
          <button
            disabled={pending}
            className={`${b} text-red-500`}
            onClick={run(() => setSuspended(userId, true), `@${username} askıya alınsın mı? Giriş yapamaz ve gönderileri gizlenir.`)}
          >
            Askıya al
          </button>
        ))}
      <button
        disabled={pending}
        className={b}
        onClick={run(
          () => setAdmin(userId, !isAdmin),
          isAdmin ? `@${username} yöneticilikten çıkarılsın mı?` : `@${username} yönetici yapılsın mı? Tüm yönetici yetkilerine sahip olur.`,
        )}
      >
        {isAdmin ? "Yöneticiliği kaldır" : "Yönetici yap"}
      </button>
    </div>
  );
}
