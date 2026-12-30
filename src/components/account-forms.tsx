"use client";

import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { Field } from "@/components/common";
import { ConfirmButton } from "@/components/confirm-button";
import { PasswordInput } from "@/components/password-input";
import { Spinner } from "@/components/spinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { apiFetch, useAction } from "@/lib/client";
import { TARGET_BATCHES } from "@/lib/constants";
import type { Lang } from "@/lib/types";

export function ProfileForm({ fullName, targetBatch }: { fullName: string; targetBatch: string }) {
  const { pending, errors, run } = useAction();
  const batches = TARGET_BATCHES.includes(targetBatch) ? TARGET_BATCHES : [targetBatch, ...TARGET_BATCHES];
  return (
    <form noValidate className="grid gap-4" onSubmit={(e) => { e.preventDefault(); const data = Object.fromEntries(new FormData(e.currentTarget)); void run(() => apiFetch("/api/profile", "PATCH", data), { success: "Profile saved.", refresh: true }); }}>
      <Field label="Full name" name="fullName" error={errors.fullName}><Input id="fullName" name="fullName" defaultValue={fullName} autoComplete="name" aria-invalid={!!errors.fullName} /></Field>
      <Field label="Target BCS batch" name="targetBatch" error={errors.targetBatch}><NativeSelect id="targetBatch" name="targetBatch" defaultValue={targetBatch}>{batches.map((b) => <NativeSelectOption key={b} value={b}>{b} BCS</NativeSelectOption>)}</NativeSelect></Field>
      <Button type="submit" disabled={pending} className="justify-self-start">{pending && <Spinner />}Save profile</Button>
    </form>
  );
}

const noop = () => () => {};
export function AppearanceForm() {
  const { theme, setTheme } = useTheme();
  // The saved theme is only known in the browser, so the server renders the default.
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  return (
    <Field label="Theme" name="theme">
      <NativeSelect id="theme" className="sm:w-60" value={mounted ? theme : "light"} onChange={(e) => setTheme(e.target.value)}><NativeSelectOption value="light">Light</NativeSelectOption><NativeSelectOption value="dark">Dark</NativeSelectOption><NativeSelectOption value="system">Match my device</NativeSelectOption></NativeSelect>
    </Field>
  );
}

export function LanguageForm({ value }: { value: Lang }) {
  const { pending, run } = useAction();
  return (
    <Field label="Explanation language" name="preferredLanguage" hint="Used first for AI reports and explanations.">
      <NativeSelect id="preferredLanguage" className="sm:w-60" defaultValue={value} disabled={pending} onChange={(e) => void run(() => apiFetch("/api/profile/preferences", "PATCH", { preferredLanguage: e.target.value }), { success: "Language saved.", refresh: true })}><NativeSelectOption value="BN">বাংলা</NativeSelectOption><NativeSelectOption value="EN">English</NativeSelectOption></NativeSelect>
    </Field>
  );
}

export function PasswordForm() {
  const { pending, errors, run } = useAction();
  return (
    <form method="post" noValidate className="grid gap-4 sm:max-w-sm" onSubmit={async (e) => {
      e.preventDefault();
      const form = e.currentTarget;
      if (await run(() => apiFetch("/api/auth/password", "POST", Object.fromEntries(new FormData(form))), { success: "Password changed. Other devices were signed out." })) form.reset();
    }}>
      <Field label="Current password" name="currentPassword" error={errors.currentPassword}><PasswordInput id="currentPassword" name="currentPassword" autoComplete="current-password" aria-invalid={!!errors.currentPassword} /></Field>
      <Field label="New password" name="newPassword" error={errors.newPassword} hint="At least 8 characters, with a letter and a number."><PasswordInput id="newPassword" name="newPassword" autoComplete="new-password" aria-invalid={!!errors.newPassword} /></Field>
      <Button type="submit" disabled={pending} className="justify-self-start">{pending && <Spinner />}Change password</Button>
    </form>
  );
}

export function SessionsForm() {
  const { run } = useAction();
  return <ConfirmButton label="Sign out other devices" title="Sign out other devices?" description="Every other phone and browser will need your password again. You stay logged in here." confirmLabel="Sign them out" size="default" destructive={false}
    onConfirm={() => run(() => apiFetch<{ signedOut: number }>("/api/auth/sessions", "DELETE"), { success: (d) => (d.signedOut ? `Signed out ${d.signedOut} other ${d.signedOut === 1 ? "session" : "sessions"}.` : "No other devices were logged in.") })} />;
}
