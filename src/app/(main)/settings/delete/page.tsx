import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/PageHeader";
import { DeleteAccountForm } from "@/components/SettingsForms";

export const metadata = { title: "Hesabı sil" };

export default async function DeleteAccountPage() {
  await requireUser();
  return (
    <>
      <PageHeader title="Hesabı sil" back="/settings" />
      <DeleteAccountForm />
    </>
  );
}
