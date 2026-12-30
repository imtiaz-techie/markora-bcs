import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { readParams } from "@/components/common";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await readParams(searchParams);
  // Only paths inside this site: "//evil.com" and "/\evil.com" would leave it.
  const safeNext = next && /^\/(?![/\\])/.test(next) ? next : undefined;
  return (
    <>
      <h1 className="mb-6 text-2xl font-bold">Log in</h1>
      <AuthForm mode="login" next={safeNext} />
      <p className="mt-6 text-sm text-muted-foreground">New here? <Link href="/register" className="font-medium text-primary underline underline-offset-4">Create a free account</Link></p>
    </>
  );
}
