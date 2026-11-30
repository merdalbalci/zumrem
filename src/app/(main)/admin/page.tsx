import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { timeAgo } from "@/lib/format";
import { PageHeader, Tabs } from "@/components/PageHeader";
import { Avatar } from "@/components/Avatar";
import { MemberButtons, ReportButtons } from "@/components/AdminButtons";

export const metadata = { title: "Yönetici paneli" };

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ tab?: string; q?: string }> }) {
  const me = await requireUser();
  if (!me.isAdmin) notFound();
  const { tab = "reports", q = "" } = await searchParams;
  const weekAgo = new Date(Date.now() - 7 * 86400_000);

  const [users, newUsers, posts, newPosts, messages, openReports, suspended] = await Promise.all([
    db.user.count(),
    db.user.count({ where: { createdAt: { gte: weekAgo } } }),
    db.post.count(),
    db.post.count({ where: { createdAt: { gte: weekAgo } } }),
    db.message.count(),
    db.report.count({ where: { status: "OPEN" } }),
    db.user.count({ where: { suspendedAt: { not: null } } }),
  ]);
  const stats = [
    { label: "Üye", value: users, sub: `bu hafta +${newUsers}` },
    { label: "Gönderi", value: posts, sub: `bu hafta +${newPosts}` },
    { label: "Mesaj", value: messages },
    { label: "Açık şikâyet", value: openReports, warn: openReports > 0 },
    { label: "Askıdaki hesap", value: suspended },
  ];

  return (
    <>
      <PageHeader title="Yönetici paneli" subtitle="Yalnızca yöneticiler görebilir" back="/settings">
        <Tabs
          tabs={[
            { href: "/admin", label: `Şikâyetler${openReports ? ` (${openReports})` : ""}`, active: tab === "reports" },
            { href: "/admin?tab=members", label: "Üyeler", active: tab === "members" },
          ]}
        />
      </PageHeader>
      <div className="grid grid-cols-2 gap-2 border-b border-line p-4 sm:grid-cols-5">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl bg-card p-3">
            <p className={`text-2xl font-extrabold tabular-nums ${s.warn ? "text-red-500" : ""}`}>{s.value.toLocaleString("tr-TR")}</p>
            <p className="text-sm text-muted">{s.label}</p>
            {s.sub && <p className="text-xs text-muted">{s.sub}</p>}
          </div>
        ))}
      </div>
      {tab === "members" ? <Members q={q} meId={me.id} /> : <Reports />}
    </>
  );
}

async function Reports() {
  const reports = await db.report.findMany({
    where: { status: "OPEN" },
    include: {
      reporter: { select: { username: true } },
      user: { select: { id: true, username: true, displayName: true, avatarUrl: true, suspendedAt: true } },
      post: { select: { id: true, content: true, imageUrl: true } },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  if (!reports.length) return <p className="px-6 py-12 text-center text-muted">Bekleyen şikâyet yok. 🎉</p>;
  return (
    <ul>
      {reports.map((r) => (
        <li key={r.id} className="border-b border-line px-4 py-4">
          <div className="flex items-center gap-2 text-sm text-muted">
            <span className="rounded-full bg-red-500/10 px-2 py-0.5 font-semibold text-red-500">{r.reason}</span>
            <span>
              @{r.reporter.username} şikâyet etti · {timeAgo(r.createdAt)}
            </span>
          </div>
          {r.note && <p className="mt-2 text-sm italic">&ldquo;{r.note}&rdquo;</p>}
          <Link href={r.post ? `/post/${r.post.id}` : `/u/${r.user.username}`} className="mt-3 flex gap-3 rounded-xl border border-line p-3 hover:bg-hover">
            <Avatar user={r.user} size={36} />
            <div className="min-w-0">
              <p className="text-sm">
                <b>{r.user.displayName}</b> <span className="text-muted">@{r.user.username}</span>
                {r.user.suspendedAt && <span className="ml-2 text-xs font-semibold text-red-500">askıda</span>}
              </p>
              {r.post ? (
                <p className="mt-1 line-clamp-4 whitespace-pre-wrap text-[15px]">{r.post.content || "(yalnızca görsel)"}</p>
              ) : r.postId ? (
                <p className="mt-1 text-sm text-muted">(gönderi silinmiş)</p>
              ) : (
                <p className="mt-1 text-sm text-muted">Hesap şikâyeti</p>
              )}
            </div>
          </Link>
          <ReportButtons reportId={r.id} hasPost={!!r.post} username={r.user.username} />
        </li>
      ))}
    </ul>
  );
}

async function Members({ q, meId }: { q: string; meId: string }) {
  const query = q.trim().replace(/^@/, "");
  const members = await db.user.findMany({
    where: query
      ? { OR: [{ username: { contains: query, mode: "insensitive" } }, { displayName: { contains: query, mode: "insensitive" } }, { email: { contains: query, mode: "insensitive" } }] }
      : {},
    select: {
      id: true, username: true, displayName: true, avatarUrl: true, email: true, isAdmin: true, suspendedAt: true, createdAt: true,
      _count: { select: { posts: true, reportsAbout: { where: { status: "OPEN" } } } },
    },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return (
    <>
      <form action="/admin" className="border-b border-line px-4 py-3">
        <input type="hidden" name="tab" value="members" />
        <input name="q" defaultValue={q} placeholder="Ad, kullanıcı adı veya e-posta ile ara" className="w-full rounded-full border border-transparent bg-card px-4 py-2.5 outline-none focus:border-accent" />
      </form>
      {members.length === 0 && <p className="px-6 py-12 text-center text-muted">Üye bulunamadı.</p>}
      <ul>
        {members.map((u) => (
          <li key={u.id} className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-3">
            <Link href={`/u/${u.username}`} className="flex min-w-0 flex-1 items-center gap-3">
              <Avatar user={u} size={40} />
              <span className="min-w-0">
                <span className="flex flex-wrap items-center gap-1.5">
                  <span className="truncate font-semibold">{u.displayName}</span>
                  {u.isAdmin && <span className="rounded bg-accent/15 px-1.5 text-xs font-semibold text-accent">yönetici</span>}
                  {u.suspendedAt && <span className="rounded bg-red-500/15 px-1.5 text-xs font-semibold text-red-500">askıda</span>}
                  {u._count.reportsAbout > 0 && <span className="rounded bg-amber-500/15 px-1.5 text-xs font-semibold text-amber-600">{u._count.reportsAbout} şikâyet</span>}
                </span>
                <span className="block truncate text-sm text-muted">@{u.username} · {u.email}</span>
                <span className="block text-xs text-muted">{u._count.posts} gönderi · {u.createdAt.toLocaleDateString("tr-TR")} katıldı</span>
              </span>
            </Link>
            {u.id !== meId && <MemberButtons userId={u.id} username={u.username} isAdmin={u.isAdmin} suspended={!!u.suspendedAt} />}
          </li>
        ))}
      </ul>
    </>
  );
}
