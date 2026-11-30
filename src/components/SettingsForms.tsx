"use client";

import { useActionState, useOptimistic, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  changeEmail,
  changePassword,
  changeUsername,
  deleteAccount,
  toggleBlock,
  updatePrivacy,
  updateTheme,
  type FormState,
} from "@/app/actions";

const field = "w-full rounded-lg border border-line bg-transparent px-3 py-2.5 outline-none focus:border-accent";
const btn = "self-end rounded-full bg-fg px-5 py-2 font-bold text-bg disabled:opacity-50";

function Status({ state, ok }: { state: FormState; ok: string }) {
  if (state?.error) return <p className="text-sm text-red-500" role="alert">{state.error}</p>;
  if (state?.ok) return <p className="text-sm text-emerald-500">{ok}</p>;
  return null;
}

function Section({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-line px-4 py-5">
      <h2 className="text-lg font-bold">{title}</h2>
      {desc && <p className="mt-0.5 text-sm text-muted">{desc}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function UsernameForm({ username }: { username: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(changeUsername, undefined);
  return (
    <Section title="Kullanıcı adı" desc="Profil adresin değişir. Eski @adınla yapılmış bahsetmeler artık sana bağlanmaz.">
      <form action={action} className="flex flex-col gap-3">
        <div className="flex items-center rounded-lg border border-line focus-within:border-accent">
          <span className="pl-3 text-muted">@</span>
          <input name="username" defaultValue={username} required pattern="[A-Za-z0-9_]{3,20}" title="3-20 karakter: harf, rakam, _" className="w-full bg-transparent px-1 py-2.5 outline-none" autoComplete="off" />
        </div>
        <Status state={state} ok="Kullanıcı adın değişti." />
        <button disabled={pending} className={btn}>{pending ? "Kaydediliyor…" : "Kaydet"}</button>
      </form>
    </Section>
  );
}

export function EmailForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(changeEmail, undefined);
  return (
    <Section title="E-posta" desc={`Şu anki: ${email}`}>
      <form action={action} className="flex flex-col gap-3">
        <input name="email" type="email" required placeholder="Yeni e-posta" className={field} autoComplete="email" />
        <input name="password" type="password" required placeholder="Onay için şifren" className={field} autoComplete="current-password" />
        <Status state={state} ok="E-postan güncellendi." />
        <button disabled={pending} className={btn}>{pending ? "Kaydediliyor…" : "E-postayı değiştir"}</button>
      </form>
    </Section>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(changePassword, undefined);
  return (
    <Section title="Şifre" desc="Şifreni değiştirince diğer cihazlardaki oturumların kapanır.">
      <form action={action} className="flex flex-col gap-3" key={state?.ok ? "done" : "form"}>
        <input name="current" type="password" required placeholder="Mevcut şifre" className={field} autoComplete="current-password" />
        <input name="next" type="password" required minLength={8} placeholder="Yeni şifre (en az 8 karakter)" className={field} autoComplete="new-password" />
        <input name="confirm" type="password" required minLength={8} placeholder="Yeni şifre (tekrar)" className={field} autoComplete="new-password" />
        <Status state={state} ok="Şifren değişti." />
        <button disabled={pending} className={btn}>{pending ? "Kaydediliyor…" : "Şifreyi değiştir"}</button>
      </form>
    </Section>
  );
}

type Choice<T extends string> = { value: T; label: string; desc: string };

function Choices<T extends string>({ name, value, options, onChange }: { name: string; value: T; options: Choice<T>[]; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-col gap-1">
      {options.map((o) => (
        <label key={o.value} className="flex cursor-pointer items-start gap-3 rounded-lg px-2 py-2.5 hover:bg-hover">
          <input type="radio" name={name} checked={value === o.value} onChange={() => onChange(o.value)} className="mt-1 h-4 w-4 accent-[var(--accent)]" />
          <span>
            <span className="block font-medium">{o.label}</span>
            <span className="block text-sm text-muted">{o.desc}</span>
          </span>
        </label>
      ))}
    </div>
  );
}

export function PrivacyForm({ dmPolicy }: { dmPolicy: "EVERYONE" | "FOLLOWING" | "NOBODY" }) {
  const [value, setValue] = useOptimistic(dmPolicy);
  const [pending, start] = useTransition();
  return (
    <Section title="Kimler sana mesaj atabilir?" desc="Değişiklik hemen kaydedilir. Mevcut sohbetlerin de bu ayara uyar.">
      <Choices
        name="dm"
        value={value}
        onChange={(v) => start(async () => { setValue(v); await updatePrivacy(v); })}
        options={[
          { value: "EVERYONE", label: "Herkes", desc: "Zümrem'deki her üye sana mesaj atabilir." },
          { value: "FOLLOWING", label: "Takip ettiklerim", desc: "Yalnızca senin takip ettiğin kişiler mesaj atabilir." },
          { value: "NOBODY", label: "Hiç kimse", desc: "Kimse sana yeni mesaj atamaz." },
        ]}
      />
      {pending && <p className="mt-2 text-sm text-muted">Kaydediliyor…</p>}
    </Section>
  );
}

export function UnblockButton({ userId }: { userId: string }) {
  const [pending, start] = useTransition();
  const router = useRouter();
  return (
    <button
      disabled={pending}
      onClick={() => start(async () => { await toggleBlock(userId); router.refresh(); })}
      className="shrink-0 rounded-full border border-line px-4 py-1.5 text-sm font-semibold hover:bg-hover disabled:opacity-50"
    >
      {pending ? "…" : "Engeli kaldır"}
    </button>
  );
}

export function ThemeForm({ theme }: { theme: "SYSTEM" | "LIGHT" | "DARK" }) {
  const [value, setValue] = useOptimistic(theme);
  const [, start] = useTransition();
  return (
    <Section title="Tema" desc="Sitenin renklerini seç. Değişiklik hemen uygulanır.">
      <Choices
        name="theme"
        value={value}
        onChange={(v) =>
          start(async () => {
            setValue(v);
            if (v === "SYSTEM") document.documentElement.removeAttribute("data-theme");
            else document.documentElement.setAttribute("data-theme", v === "DARK" ? "dark" : "light");
            await updateTheme(v);
          })
        }
        options={[
          { value: "SYSTEM", label: "Cihazıma göre", desc: "Telefonun ya da bilgisayarın açık/koyu ayarını izler." },
          { value: "LIGHT", label: "Açık", desc: "Beyaz zemin, koyu yazı." },
          { value: "DARK", label: "Koyu", desc: "Siyah zemin, açık yazı. Gece okumak için rahat." },
        ]}
      />
    </Section>
  );
}

export function DeleteAccountForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(deleteAccount, undefined);
  return (
    <Section title="Hesabı kalıcı olarak sil">
      <div className="rounded-xl bg-red-500/10 p-3 text-sm">
        <p className="font-semibold text-red-500">Bu işlem geri alınamaz.</p>
        <ul className="mt-1 list-disc pl-5 text-fg/90">
          <li>Profilin, gönderilerin, yanıtların, beğenilerin ve mesajların silinir.</li>
          <li>Yüklediğin fotoğraflar sunucudan kaldırılır.</li>
          <li>Kullanıcı adın serbest kalır; başkası alabilir.</li>
        </ul>
      </div>
      <form
        action={action}
        className="mt-4 flex flex-col gap-3"
        onSubmit={(e) => {
          if (!confirm("Hesabın ve tüm verilerin kalıcı olarak silinecek. Emin misin?")) e.preventDefault();
        }}
      >
        <input name="password" type="password" required placeholder="Şifren" className={field} autoComplete="current-password" />
        <input name="confirm" required placeholder='Onaylamak için "SİL" yaz' className={field} autoComplete="off" />
        <Status state={state} ok="" />
        <button disabled={pending} className="self-end rounded-full bg-red-500 px-5 py-2 font-bold text-white disabled:opacity-50">
          {pending ? "Siliniyor…" : "Hesabımı sil"}
        </button>
      </form>
    </Section>
  );
}
