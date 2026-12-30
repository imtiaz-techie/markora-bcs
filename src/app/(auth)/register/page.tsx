import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <>
      <h1 className="text-3xl font-bold">Create your account</h1>
      <p className="mt-2 mb-8 text-muted-foreground">Free to start. No card needed.</p>
      <AuthForm mode="register" />
      <p className="mt-8 text-sm text-muted-foreground">Already registered? <Link href="/login" className="font-semibold text-primary underline-offset-4 hover:underline">Log in</Link></p>
    </>
  );
}
