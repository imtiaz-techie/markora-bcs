import type { Metadata } from "next";
import { Meter, NavyPanel, PageHeader, PlanBadge, SectionHeader, Tag } from "@/components/common";
import { PlanCards } from "@/components/marketing/plan-cards";
import { PlanTable } from "@/components/plan-table";
import { CancelPlan, CheckoutButton } from "@/components/subscription-actions";
import { formatDate } from "@/lib/dates";
import { requireUser } from "@/server/auth";
import { getSettings } from "@/server/settings";
import { getAccess, listSubscriptions } from "@/server/subscriptions";

export const metadata: Metadata = { title: "Subscription" };
const SOURCE = { CHECKOUT: "Checkout", ADMIN: "Added by admin", SEED: "Demo data" };
const DAY = 86_400_000;

export default async function SubscriptionPage() {
  const user = await requireUser();
  // Access first: it relabels an ended period, so the history below shows it as expired.
  const access = await getAccess(user.id);
  const [s, history] = await Promise.all([getSettings(), listSubscriptions(user.id)]);
  const latest = history[0];
  const now = new Date().getTime();
  const daysLeft = access.expiresAt ? Math.ceil((access.expiresAt.getTime() - now) / DAY) : 0;
  const daysTotal = access.expiresAt ? Math.max(1, Math.round((access.expiresAt.getTime() - access.startsAt!.getTime()) / DAY)) : 1;
  return (
    <>
      <PageHeader title="Subscription" meta={<PlanBadge plan={access.plan} />} description={access.isPro ? undefined : latest?.status === "EXPIRED" ? `Your last Pro period ended on ${formatDate(latest.expiresAt)}.` : "You are on Free. Pro removes every limit."} />
      {access.isPro ? (
        <NavyPanel className="sm:p-9">
          <div className="grid gap-8 md:grid-cols-[1.4fr_1fr] md:items-end">
            <div><h2 className="text-2xl font-bold sm:text-3xl">You are on Pro</h2><p className="mt-2 text-navy-muted">Started {formatDate(access.startsAt!)}. Ends {formatDate(access.expiresAt!)}, then you return to Free.</p><Meter className="mt-7" track="bg-navy-line" tone="teal" value={(daysLeft / daysTotal) * 100} label={`${daysLeft} of ${daysTotal} days left`} /></div>
            <div className="flex items-end justify-between gap-6 md:justify-end"><p><span className="block text-5xl font-bold tracking-tight tabular-nums">{daysLeft}</span><span className="text-sm text-navy-muted">{daysLeft === 1 ? "day" : "days"} left</span></p><span className="text-foreground"><CancelPlan /></span></div>
          </div>
        </NavyPanel>
      ) : <div className="max-w-4xl py-3"><PlanCards s={s} freeAction={<p className="grid h-12 place-items-center rounded-lg bg-muted text-sm font-medium text-muted-foreground">Your current plan</p>} proAction={<CheckoutButton price={s.proPriceBdt} days={s.proDurationDays} />} /></div>}
      <div className="mt-10 grid items-start gap-8 xl:grid-cols-[1.7fr_1fr]">
        <div><SectionHeader title="Free and Pro, limit by limit" className="mb-4" /><PlanTable s={s} /></div>
        <div>
          <SectionHeader title="Pro history" className="mb-4" />
          {history.length ? (
            <ul className="divide-y border-y">{history.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 py-3.5">
                <span className="text-sm font-medium">{formatDate(h.startsAt)} to {formatDate(h.expiresAt)}<span className="block font-normal text-muted-foreground">{SOURCE[h.source]}{h.amount > 0 && `, ৳${h.amount} (simulated)`}</span></span>
                <Tag tone={h.status === "ACTIVE" ? "good" : "neutral"}>{h.status === "ACTIVE" ? "Active" : h.status === "EXPIRED" ? "Expired" : "Cancelled"}</Tag>
              </li>
            ))}</ul>
          ) : <p className="border-y py-4 text-sm text-muted-foreground">No Pro periods yet.</p>}
        </div>
      </div>
    </>
  );
}
