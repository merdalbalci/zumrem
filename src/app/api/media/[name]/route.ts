import { readFile } from "fs/promises";
import path from "path";
import { MIME_BY_EXT, UPLOAD_DIR } from "@/lib/uploads";

export async function GET(_: Request, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const m = /^[a-f0-9]{24}\.(jpg|png|gif|webp)$/.exec(name);
  if (!m) return new Response("Bulunamadı", { status: 404 });
  try {
    const data = await readFile(path.join(UPLOAD_DIR, name));
    return new Response(data, {
      headers: {
        "Content-Type": MIME_BY_EXT[m[1]],
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("Bulunamadı", { status: 404 });
  }
}
