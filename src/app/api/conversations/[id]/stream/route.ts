import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { bus } from "@/lib/events";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// Server-Sent Events: sohbetteki yeni mesajları anında istemciye iletir.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await getCurrentUser();
  if (!me) return new Response("Yetkisiz", { status: 401 });
  const member = await db.conversationMember.findUnique({
    where: { conversationId_userId: { conversationId: id, userId: me.id } },
  });
  if (!member) return new Response("Yasak", { status: 403 });

  const encoder = new TextEncoder();
  let cleanup = () => {};
  const stream = new ReadableStream({
    start(controller) {
      const send = (data: unknown) => controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
      const onMessage = (msg: unknown) => send(msg);
      const ping = setInterval(() => controller.enqueue(encoder.encode(`: ping\n\n`)), 25000);
      bus.on(`convo:${id}`, onMessage);
      cleanup = () => {
        clearInterval(ping);
        bus.off(`convo:${id}`, onMessage);
      };
      req.signal.addEventListener("abort", () => {
        cleanup();
        try {
          controller.close();
        } catch {}
      });
    },
    cancel() {
      cleanup();
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
