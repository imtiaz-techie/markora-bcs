import type { Metadata } from "next";
import { AppearanceForm, LanguageForm, PasswordForm, SessionsForm } from "@/components/account-forms";
import { PageHeader, Panel } from "@/components/common";
import { requireUser } from "@/server/auth";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser();
  return (
    <>
      <PageHeader title="Settings" />
      <div className="grid gap-4">
        <Panel title="Display and language"><div className="grid gap-5"><AppearanceForm /><LanguageForm value={user.preferredLanguage} /></div></Panel>
        <Panel title="Password"><PasswordForm /></Panel>
        <Panel title="Devices" description="Use this if you logged in on a shared computer."><SessionsForm /></Panel>
      </div>
    </>
  );
}
