import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/PageHeader";
import { ProfileForm } from "@/components/ProfileForm";

export const metadata = { title: "Profili düzenle" };

export default async function ProfileSettingsPage() {
  const me = await requireUser();
  return (
    <>
      <PageHeader title="Profili düzenle" back="/settings" />
      <ProfileForm me={me} />
    </>
  );
}
