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
      <h1 className="text-3xl font-bold">Welcome back</h1>
      <p className="mt-2 mb-8 text-muted-foreground">Log in to pick up where you stopped.</p>
      <AuthForm mode="login" next={safeNext} />
      <p className="mt-8 text-sm text-muted-foreground">New here? <Link href="/register" className="font-semibold text-primary underline-offset-4 hover:underline">Create a free account</Link></p>
    </>
  );
}
