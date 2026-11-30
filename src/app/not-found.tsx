import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 px-4 text-center">
      <h1 className="text-3xl font-extrabold">Sayfa bulunamadı</h1>
      <p className="text-muted">Aradığın sayfa silinmiş ya da hiç var olmamış olabilir.</p>
      <Link href="/" className="rounded-full bg-accent px-5 py-2 font-bold text-white">Ana sayfaya dön</Link>
    </div>
  );
}
