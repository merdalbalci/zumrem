import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/PageHeader";
import { EmailForm, PasswordForm, UsernameForm } from "@/components/SettingsForms";

export const metadata = { title: "Hesap" };

export default async function AccountSettingsPage() {
  const me = await requireUser();
  return (
    <>
      <PageHeader title="Hesap" back="/settings" />
      <UsernameForm username={me.username} />
      <EmailForm email={me.email} />
      <PasswordForm />
    </>
  );
}
