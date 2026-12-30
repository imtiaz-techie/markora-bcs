import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = { title: "Create account" };

export default function RegisterPage() {
  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Create your account</h1>
      <AuthForm mode="register" />
      <p className="mt-6 text-sm text-muted-foreground">Already registered? <Link href="/login" className="font-medium text-primary underline underline-offset-4">Log in</Link></p>
    </>
  );
}
