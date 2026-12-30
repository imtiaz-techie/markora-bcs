import type { Metadata } from "next";
import { PageHeader, Panel, Tag } from "@/components/common";
import { PlanTable } from "@/components/plan-table";
import { CancelPlan, CheckoutButton } from "@/components/subscription-actions";
import { formatDate } from "@/lib/dates";
import { requireUser } from "@/server/auth";
import { getSettings } from "@/server/settings";
import { getAccess, listSubscriptions } from "@/server/subscriptions";

export const metadata: Metadata = { title: "Subscription" };
const SOURCE = { CHECKOUT: "Checkout", ADMIN: "Added by admin", SEED: "Demo data" };

export default async function SubscriptionPage() {
  const user = await requireUser();
  // Access first: it relabels an ended period, so the history below shows it as expired.
  const access = await getAccess(user.id);
  const [s, history] = await Promise.all([getSettings(), listSubscriptions(user.id)]);
  const latest = history[0];
  return (
    <>
      <PageHeader title="Subscription" />
      <div className="grid gap-4">
        <Panel>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold">You are on {access.isPro ? "Pro" : "Free"}</h2>
              <p className="text-muted-foreground">
                {access.isPro ? `Started ${formatDate(access.startsAt!)}. Ends ${formatDate(access.expiresAt!)}, then you return to Free.`
                  : latest?.status === "EXPIRED" ? `Your last Pro period ended on ${formatDate(latest.expiresAt)}.` : `Pro costs ৳${s.proPriceBdt} for ${s.proDurationDays} days.`}
              </p>
            </div>
            {access.isPro ? <CancelPlan /> : <CheckoutButton price={s.proPriceBdt} days={s.proDurationDays} />}
          </div>
        </Panel>
        <PlanTable s={s} />
        {history.length > 0 && (
          <Panel title="Pro history">
            <ul className="divide-y">{history.map((h) => (
              <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0">
                <span>{formatDate(h.startsAt)} to {formatDate(h.expiresAt)}<span className="block text-sm text-muted-foreground">{SOURCE[h.source]}{h.amount > 0 && `, ৳${h.amount} (simulated)`}</span></span>
                <Tag tone={h.status === "ACTIVE" ? "good" : "neutral"}>{h.status === "ACTIVE" ? "Active" : h.status === "EXPIRED" ? "Expired" : "Cancelled"}</Tag>
              </li>
            ))}</ul>
          </Panel>
        )}
      </div>
    </>
  );
}
