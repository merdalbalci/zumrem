"use client";

import { useEffect, useRef, useState } from "react";
import { markConversationRead, sendMessage } from "@/app/actions";
import { SendIcon } from "./icons";

type Msg = { id: string; senderId: string; content: string; createdAt: string; pending?: boolean };

export function ChatRoom({
  conversationId,
  meId,
  initial,
  header,
}: {
  conversationId: string;
  meId: string;
  initial: Msg[];
  header: React.ReactNode;
}) {
  const [messages, setMessages] = useState<Msg[]>(initial);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const add = (m: Msg) =>
    setMessages((prev) => (prev.some((p) => p.id === m.id) ? prev : [...prev, m]));

  // Gerçek zamanlı: Server-Sent Events ile yeni mesajları dinle
  useEffect(() => {
    const es = new EventSource(`/api/conversations/${conversationId}/stream`);
    es.onmessage = (e) => {
      const m = JSON.parse(e.data) as Msg;
      add(m);
      if (m.senderId !== meId) markConversationRead(conversationId);
    };
    return () => es.close();
  }, [conversationId, meId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const content = text.trim();
    if (!content) return;
    setText("");
    setError(null);
    const tempId = `tmp-${Date.now()}`;
    setMessages((p) => [...p, { id: tempId, senderId: meId, content, createdAt: new Date().toISOString(), pending: true }]);
    try {
      const saved = await sendMessage(conversationId, content);
      setMessages((p) => {
        const without = p.filter((m) => m.id !== tempId);
        return saved && !without.some((m) => m.id === saved.id) ? [...without, saved] : without;
      });
    } catch {
      setMessages((p) => p.filter((m) => m.id !== tempId));
      setText(content);
      setError("Mesaj gönderilemedi. Tekrar dene.");
    }
  }

  return (
    <>
      <div className="flex-1 overflow-y-auto">
        {header}
        <div className="flex flex-col gap-1 px-4 py-4">
          {messages.map((m, i) => {
            const mine = m.senderId === meId;
            const prev = messages[i - 1];
            const showTime = !prev || new Date(m.createdAt).getTime() - new Date(prev.createdAt).getTime() > 10 * 60_000;
            return (
              <div key={m.id} className="flex flex-col">
                {showTime && (
                  <p className="my-2 text-center text-xs text-muted">
                    {new Date(m.createdAt).toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short" })}
                  </p>
                )}
                <p
                  className={`max-w-[80%] whitespace-pre-wrap break-words rounded-3xl px-4 py-2 ${
                    mine ? "self-end rounded-br-md bg-accent text-white" : "self-start rounded-bl-md bg-card"
                  } ${m.pending ? "opacity-60" : ""}`}
                >
                  {m.content}
                </p>
              </div>
            );
          })}
          <div ref={endRef} />
        </div>
      </div>
      <form onSubmit={submit} className="border-t border-line p-3">
        {error && <p className="mb-2 text-sm text-red-500">{error}</p>}
        <div className="flex items-center gap-2 rounded-2xl bg-card px-3">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Mesaj yaz"
            maxLength={2000}
            className="min-w-0 flex-1 bg-transparent py-3 outline-none"
            aria-label="Mesaj"
            autoFocus
          />
          <button disabled={!text.trim()} className="rounded-full p-2 text-accent disabled:opacity-40" aria-label="Gönder">
            <SendIcon />
          </button>
        </div>
      </form>
    </>
  );
}
