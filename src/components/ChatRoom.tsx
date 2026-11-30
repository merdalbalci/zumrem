"use client";

import { useEffect, useRef, useState } from "react";
import { editMessage, markConversationRead, sendMessage } from "@/app/actions";
import { SendIcon } from "./icons";

type Msg = { id: string; senderId: string; content: string; createdAt: string; editedAt?: string | null; pending?: boolean };
type EditEvent = { type: "edit"; id: string; content: string; editedAt: string };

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
  const [selected, setSelected] = useState<string | null>(null); // seçenekleri açık olan mesaj
  const [editing, setEditing] = useState<Msg | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const add = (m: Msg) => setMessages((prev) => (prev.some((p) => p.id === m.id) ? prev : [...prev, m]));
  const applyEdit = (ev: EditEvent) =>
    setMessages((prev) => prev.map((m) => (m.id === ev.id ? { ...m, content: ev.content, editedAt: ev.editedAt } : m)));

  // Gerçek zamanlı: Server-Sent Events ile yeni ve düzenlenen mesajları dinle
  useEffect(() => {
    const es = new EventSource(`/api/conversations/${conversationId}/stream`);
    es.onmessage = (e) => {
      const data = JSON.parse(e.data) as Msg | EditEvent;
      if ("type" in data && data.type === "edit") return applyEdit(data);
      const m = data as Msg;
      add(m);
      if (m.senderId !== meId) markConversationRead(conversationId);
    };
    return () => es.close();
  }, [conversationId, meId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  function startEdit(m: Msg) {
    setSelected(null);
    setEditing(m);
    setText(m.content);
    setError(null);
    setTimeout(() => inputRef.current?.focus(), 0);
  }

  function cancelEdit() {
    setEditing(null);
    setText("");
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const content = text.trim();
    if (!content) return;
    setError(null);

    if (editing) {
      const target = editing;
      setEditing(null);
      setText("");
      if (content === target.content) return;
      try {
        const res = await editMessage(target.id, content);
        if (res) applyEdit(res);
      } catch {
        setEditing(target);
        setText(content);
        setError("Mesaj düzenlenemedi. Tekrar dene.");
      }
      return;
    }

    setText("");
    const tempId = `tmp-${Date.now()}`;
    setMessages((p) => [...p, { id: tempId, senderId: meId, content, createdAt: new Date().toISOString(), pending: true }]);
    try {
      const saved = await sendMessage(conversationId, content);
      if (saved && "error" in saved) {
        setMessages((p) => p.filter((m) => m.id !== tempId));
        setText(content);
        setError(saved.error);
        return;
      }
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
      <div className="flex-1 overflow-y-auto" onClick={(e) => e.target === e.currentTarget && setSelected(null)}>
        {header}
        <div className="flex flex-col gap-1 px-4 py-4">
          {messages.map((m, i) => {
            const mine = m.senderId === meId;
            const prev = messages[i - 1];
            const showTime = !prev || new Date(m.createdAt).getTime() - new Date(prev.createdAt).getTime() > 10 * 60_000;
            const canEdit = mine && !m.pending;
            return (
              <div key={m.id} className="flex flex-col">
                {showTime && (
                  <p className="my-2 text-center text-xs text-muted">
                    {new Date(m.createdAt).toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short" })}
                  </p>
                )}
                <p
                  onClick={() => canEdit && setSelected((s) => (s === m.id ? null : m.id))}
                  className={`max-w-[80%] whitespace-pre-wrap break-words rounded-3xl px-4 py-2 ${
                    mine ? "self-end rounded-br-md bg-accent text-white" : "self-start rounded-bl-md bg-card"
                  } ${m.pending ? "opacity-60" : ""} ${canEdit ? "cursor-pointer" : ""} ${editing?.id === m.id ? "ring-2 ring-amber-400" : ""}`}
                  title={canEdit ? "Seçenekler için dokun" : undefined}
                >
                  {m.content}
                </p>
                {(m.editedAt || selected === m.id) && (
                  <div className={`mt-0.5 flex items-center gap-3 px-2 text-xs text-muted ${mine ? "self-end" : "self-start"}`}>
                    {m.editedAt && <span>düzenlendi</span>}
                    {selected === m.id && (
                      <button type="button" onClick={() => startEdit(m)} className="font-semibold text-accent hover:underline">
                        Düzenle
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
          <div ref={endRef} />
        </div>
      </div>
      <form onSubmit={submit} className="border-t border-line p-3">
        {error && <p className="mb-2 text-sm text-red-500">{error}</p>}
        {editing && (
          <div className="mb-2 flex items-center justify-between rounded-xl bg-amber-400/15 px-3 py-2 text-sm">
            <span className="min-w-0 truncate">
              <b>Mesajı düzenliyorsun:</b> <span className="text-muted">{editing.content}</span>
            </span>
            <button type="button" onClick={cancelEdit} className="ml-3 shrink-0 font-semibold text-accent hover:underline">
              İptal
            </button>
          </div>
        )}
        <div className="flex items-center gap-2 rounded-2xl bg-card px-3">
          <input
            ref={inputRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && editing && cancelEdit()}
            placeholder={editing ? "Mesajı düzenle" : "Mesaj yaz"}
            maxLength={2000}
            className="min-w-0 flex-1 bg-transparent py-3 outline-none"
            aria-label="Mesaj"
            autoFocus
          />
          <button disabled={!text.trim()} className="rounded-full p-2 text-accent disabled:opacity-40" aria-label={editing ? "Kaydet" : "Gönder"}>
            {editing ? <span className="px-1 text-sm font-bold">Kaydet</span> : <SendIcon />}
          </button>
        </div>
      </form>
    </>
  );
}
