import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { postInclude } from "@/lib/posts";
import { Composer } from "@/components/Composer";
import { PageHeader } from "@/components/PageHeader";
import { Avatar } from "@/components/Avatar";
import { RichText } from "@/components/RichText";

export const metadata = { title: "Paylaş" };

export default async function ComposePage({ searchParams }: { searchParams: Promise<{ quote?: string }> }) {
  const me = await requireUser();
  const { quote } = await searchParams;
  const quoted = quote ? await db.post.findUnique({ where: { id: quote }, include: postInclude(me.id) }) : null;
  if (quote && !quoted) notFound();

  return (
    <>
      <PageHeader title={quoted ? "Alıntıla" : "Yeni gönderi"} back="/" />
      <Composer me={me} quoteId={quoted?.id} placeholder={quoted ? "Yorum ekle" : "Neler oluyor?"} autoFocus redirectTo="/">
        {quoted && (
          <div className="mb-3 rounded-2xl border border-line p-3">
            <div className="flex items-center gap-2 text-[15px]">
              <Avatar user={quoted.author} size={20} />
              <span className="font-semibold">{quoted.author.displayName}</span>
              <span className="text-muted">@{quoted.author.username}</span>
            </div>
            {quoted.content && <div className="mt-1"><RichText text={quoted.content} /></div>}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {quoted.imageUrl && <img src={quoted.imageUrl} alt="" className="mt-2 max-h-48 rounded-xl" />}
          </div>
        )}
      </Composer>
    </>
  );
}
