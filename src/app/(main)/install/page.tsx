import { PageHeader } from "@/components/PageHeader";
import { InstallApp } from "@/components/InstallApp";

export const metadata = { title: "Uygulamayı yükle" };

export default function InstallPage() {
  return (
    <>
      <PageHeader title="Uygulamayı yükle" back="/settings" />
      <InstallApp />
    </>
  );
}
