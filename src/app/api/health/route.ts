import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

// Barındırma hizmetinin "site ayakta mı?" kontrolü için.
export async function GET() {
  await db.$queryRaw`SELECT 1`;
  return Response.json({ ok: true });
}
