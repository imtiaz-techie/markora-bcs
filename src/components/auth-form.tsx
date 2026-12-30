"use client";

import { useRouter } from "next/navigation";
import { Field } from "@/components/common";
import { PasswordInput } from "@/components/password-input";
import { Spinner } from "@/components/spinner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { apiFetch, useAction } from "@/lib/client";
import { TARGET_BATCHES } from "@/lib/constants";

export function AuthForm({ mode, next }: { mode: "login" | "register"; next?: string }) {
  const router = useRouter();
  const { pending, errors, run } = useAction();
  const register = mode === "register";
  return (
    <form
      // POST keeps the password out of the URL if the form is sent before the page script has loaded.
      method="post" noValidate className="grid gap-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const data = Object.fromEntries(new FormData(e.currentTarget));
        const result = await run(() => apiFetch<{ user: { role: string } }>(`/api/auth/${mode}`, "POST", data));
        if (result) { router.replace(next ?? (result.user.role === "ADMIN" ? "/admin" : "/dashboard")); router.refresh(); }
      }}
    >
      {register && <Field label="Full name" name="fullName" error={errors.fullName}><Input id="fullName" name="fullName" autoComplete="name" required aria-invalid={!!errors.fullName} aria-describedby="fullName-note" /></Field>}
      <Field label="Email" name="email" error={errors.email}><Input id="email" name="email" type="email" autoComplete="email" required aria-invalid={!!errors.email} aria-describedby="email-note" /></Field>
      {register && (
        <Field label="Target BCS batch" name="targetBatch" error={errors.targetBatch}>
          <NativeSelect id="targetBatch" name="targetBatch" defaultValue="50th">{TARGET_BATCHES.map((b) => <NativeSelectOption key={b} value={b}>{b} BCS</NativeSelectOption>)}</NativeSelect>
        </Field>
      )}
      <Field label="Password" name="password" error={errors.password} hint={register ? "At least 8 characters, with a letter and a number." : undefined}>
        <PasswordInput id="password" name="password" autoComplete={register ? "new-password" : "current-password"} required aria-invalid={!!errors.password} aria-describedby="password-note" />
      </Field>
      <Button type="submit" size="lg" disabled={pending} className="mt-1">{pending && <Spinner />}{register ? "Create account" : "Log in"}</Button>
    </form>
  );
}
