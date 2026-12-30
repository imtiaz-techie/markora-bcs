import type { Metadata } from "next";
import { AppearanceForm, LanguageForm, PasswordForm, SessionsForm } from "@/components/account-forms";
import { PageHeader } from "@/components/common";
import { requireUser } from "@/server/auth";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser();
  const sections = [
    { id: "appearance", title: "Appearance", body: "Dark is easier on the eyes at night.", form: <AppearanceForm /> },
    { id: "language", title: "Language", body: "Applies to AI reports and explanations. Questions stay in their own language.", form: <LanguageForm value={user.preferredLanguage} /> },
    { id: "password", title: "Password", body: "Changing it signs out every other device.", form: <PasswordForm /> },
    { id: "devices", title: "Devices", body: "Use this if you logged in on a shared computer.", form: <SessionsForm /> },
  ];
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Settings" />
      <div className="divide-y rounded-2xl border bg-card shadow-card">
        {sections.map((s) => <section key={s.id} id={s.id} className="grid gap-x-8 gap-y-4 p-5 sm:p-8 md:grid-cols-[1fr_1.4fr]"><div><h2 className="text-base font-semibold">{s.title}</h2><p className="mt-1 max-w-[36ch] text-sm text-muted-foreground">{s.body}</p></div><div>{s.form}</div></section>)}
      </div>
    </div>
  );
}
