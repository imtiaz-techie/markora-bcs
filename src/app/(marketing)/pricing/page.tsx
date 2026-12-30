import type { Metadata } from "next";
import { LinkButton } from "@/components/common";
import { PlanTable } from "@/components/plan-table";
import { getCurrentUser } from "@/server/auth";
import { getSettings } from "@/server/settings";

export const metadata: Metadata = { title: "Pricing" };

export default async function PricingPage() {
  const [s, user] = await Promise.all([getSettings(), getCurrentUser()]);
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:py-16">
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Start free. Go Pro when you need more mocks.</h1>
      <div className="mt-8 flex flex-wrap items-end justify-between gap-5">
        <p><span className="font-heading text-4xl font-bold">৳{s.proPriceBdt}</span> <span className="text-muted-foreground">for {s.proDurationDays} days of Pro. It does not renew by itself.</span></p>
        <div className="flex gap-3">
          {user ? <LinkButton href="/dashboard/subscription" size="lg">Get Pro</LinkButton> : <LinkButton href="/register" size="lg">Sign up free</LinkButton>}
        </div>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">This is a demonstration checkout. No real payment is taken.</p>
      <div className="mt-8"><PlanTable s={s} /></div>
    </div>
  );
}
