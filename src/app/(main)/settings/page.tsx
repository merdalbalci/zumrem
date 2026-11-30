import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/PageHeader";
import { ProfileForm } from "@/components/ProfileForm";

export const metadata = { title: "Ayarlar" };

export default async function SettingsPage() {
  const me = await requireUser();
  return (
    <>
      <PageHeader title="Profili düzenle" back={`/u/${me.username}`} />
      <ProfileForm me={me} />
    </>
  );
}
