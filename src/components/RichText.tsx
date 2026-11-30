"use client";

import Link from "next/link";
import { Fragment } from "react";

const TOKEN = /(https?:\/\/[^\s]+|#[\p{L}\p{N}_]+|@[a-zA-Z0-9_]{3,20})/gu;

export function RichText({ text }: { text: string }) {
  const parts = text.split(TOKEN);
  return (
    <p className="whitespace-pre-wrap break-words">
      {parts.map((part, i) => {
        if (i % 2 === 0) return <Fragment key={i}>{part}</Fragment>;
        const stop = (e: React.MouseEvent) => e.stopPropagation();
        if (part.startsWith("#"))
          return (
            <Link key={i} href={`/search?q=${encodeURIComponent(part)}`} onClick={stop} className="text-accent hover:underline">
              {part}
            </Link>
          );
        if (part.startsWith("@"))
          return (
            <Link key={i} href={`/u/${part.slice(1).toLowerCase()}`} onClick={stop} className="text-accent hover:underline">
              {part}
            </Link>
          );
        return (
          <a key={i} href={part} target="_blank" rel="noopener noreferrer nofollow" onClick={stop} className="text-accent hover:underline">
            {part.replace(/^https?:\/\//, "").slice(0, 40)}
            {part.replace(/^https?:\/\//, "").length > 40 ? "…" : ""}
          </a>
        );
      })}
    </p>
  );
}
