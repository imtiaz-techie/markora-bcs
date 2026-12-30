import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PlatformSettings } from "@/lib/validation";

/** The two plans side by side. Limits come from the live settings, so they always match what the server enforces. */
export function PlanCards({ s, freeAction, proAction }: { s: PlatformSettings; freeAction?: React.ReactNode; proAction?: React.ReactNode }) {
  const plans = [
    { name: "Free", price: "৳0", per: "for as long as you like", action: freeAction, pro: false, points: [
      `${s.freeDailyPracticeLimit} practice questions a day`, `${s.freeMonthlyMockLimit} Full Mock a month`, `${s.freeDailyCommuteLimit} Quick Commute Run a day`, `Latest ${s.freeVaultVisibleLimit} mistakes, ${s.freeDailyRetryLimit} retries a day`, "Score, subject marks and answer review",
    ] },
    { name: "Pro", price: `৳${s.proPriceBdt}`, per: `for ${s.proDurationDays} days, no auto-renewal`, action: proAction, pro: true, points: [
      "Unlimited practice, mocks and commute runs", "The whole Mistake Vault, unlimited retries", "Topic analytics, score trend and insights", "AI weakness analysis and a weekly plan", "Simple explanations in Bangla and English",
    ] },
  ];
  return (
    <div className="grid gap-4 md:grid-cols-2 md:gap-0">
      {plans.map((p) => (
        <section key={p.name} aria-label={`${p.name} plan`} className={cn("flex flex-col rounded-2xl p-6 sm:p-8", p.pro ? "bg-navy text-navy-ink shadow-raised md:-my-3 md:py-11 dark:ring-1 dark:ring-navy-line" : "border bg-card shadow-card md:rounded-r-none md:border-r-0")}>
          <h3 className="text-lg font-semibold">{p.name}</h3>
          <p className="mt-3 flex flex-wrap items-baseline gap-x-2"><span className="text-4xl font-bold tracking-tight tabular-nums">{p.price}</span><span className={cn("text-sm", p.pro ? "text-navy-muted" : "text-muted-foreground")}>{p.per}</span></p>
          <ul className="mt-6 mb-8 grid gap-3 text-[0.9375rem]">
            {p.points.map((x) => <li key={x} className="flex items-start gap-3"><Check className={cn("mt-1 size-4 shrink-0", p.pro ? "text-teal" : "text-correct-ink")} aria-hidden="true" />{x}</li>)}
          </ul>
          <div className="mt-auto">{p.action}</div>
        </section>
      ))}
    </div>
  );
}
