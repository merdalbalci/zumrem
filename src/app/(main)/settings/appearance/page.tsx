import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/PageHeader";
import { ThemeForm } from "@/components/SettingsForms";

export const metadata = { title: "Görünüm" };

export default async function AppearanceSettingsPage() {
  const me = await requireUser();
  return (
    <>
      <PageHeader title="Görünüm" back="/settings" />
      <ThemeForm theme={me.theme} />
    </>
  );
}
