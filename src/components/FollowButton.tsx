"use client";

import { useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toggleFollow } from "@/app/actions";

export function FollowButton({ userId, following, loggedIn, small }: { userId: string; following: boolean; loggedIn: boolean; small?: boolean }) {
  const [on, setOn] = useOptimistic(following, (s) => !s);
  const [, start] = useTransition();
  const router = useRouter();
  return (
    <button
      onClick={(e) => {
        e.preventDefault();
        if (!loggedIn) return router.push("/login");
        start(async () => {
          setOn(null);
          await toggleFollow(userId);
        });
      }}
      className={`group shrink-0 rounded-full font-semibold transition-colors ${small ? "px-4 py-1.5 text-sm" : "px-5 py-2"} ${
        on
          ? "border border-line hover:border-red-500/50 hover:bg-red-500/10 hover:text-red-500"
          : "bg-fg text-bg hover:opacity-90"
      }`}
    >
      {on ? (
        <>
          <span className="group-hover:hidden">Takip ediliyor</span>
          <span className="hidden group-hover:inline">Takibi bırak</span>
        </>
      ) : (
        "Takip et"
      )}
    </button>
  );
}
