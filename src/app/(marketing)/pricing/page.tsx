import type { Metadata } from "next";
import { LinkButton } from "@/components/common";
import { Faq } from "@/components/marketing/faq";
import { PlanCards } from "@/components/marketing/plan-cards";
import { PlanTable } from "@/components/plan-table";
import { getCurrentUser } from "@/server/auth";
import { getSettings } from "@/server/settings";

export const metadata: Metadata = { title: "Pricing" };

export default async function PricingPage() {
  const [s, user] = await Promise.all([getSettings(), getCurrentUser()]);
  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:py-24">
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="text-4xl leading-[1.08] font-extrabold tracking-[-0.03em] sm:text-5xl">Start free. Go Pro when you need more mocks.</h1>
        <p className="mt-5 text-lg text-balance text-muted-foreground">One price, {s.proDurationDays} days, no renewal. This is a demonstration checkout, so no real payment is taken.</p>
      </div>
      <div className="mt-14">
        <PlanCards s={s}
          freeAction={<LinkButton href={user ? "/dashboard" : "/register"} size="lg" variant="outline" className="w-full">{user ? "Open dashboard" : "Create a free account"}</LinkButton>}
          proAction={<LinkButton href={user ? "/dashboard/subscription" : "/register"} size="lg" className="w-full">{user ? "Get Pro" : "Sign up, then go Pro"}</LinkButton>} />
      </div>
      <h2 className="mt-20 mb-6 text-2xl font-bold sm:text-3xl">Compare every limit</h2>
      <PlanTable s={s} />
      <h2 className="mt-20 mb-6 text-2xl font-bold sm:text-3xl">Before you decide</h2>
      <Faq items={[
        ["What happens when Pro ends?", "Your account goes back to Free limits. Results, history and every saved mistake stay where they are."],
        ["Can I cancel early?", "Yes, from the Subscription page. Free limits return straight away."],
        ["When do free limits reset?", "Daily limits reset at midnight Bangladesh time. The free Full Mock resets on the first of the month."],
      ]} />
    </div>
  );
}
