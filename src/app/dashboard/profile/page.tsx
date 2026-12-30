import type { Metadata } from "next";
import { CalendarDays, Mail, Target } from "lucide-react";
import { ProfileForm } from "@/components/account-forms";
import { LinkButton, PlanBadge } from "@/components/common";
import { initials } from "@/components/shell/nav-config";
import { formatDate } from "@/lib/dates";
import { requireUser } from "@/server/auth";
import { getAccess } from "@/server/subscriptions";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await requireUser();
  const access = await getAccess(user.id);
  const facts = [{ icon: Mail, label: "Email", value: user.email }, { icon: Target, label: "Target", value: `${user.targetBatch} BCS` }, { icon: CalendarDays, label: "Joined", value: formatDate(user.createdAt) }];
  return (
    <div className="mx-auto max-w-4xl">
      <section className="overflow-hidden rounded-2xl border bg-card shadow-card">
        <div aria-hidden="true" className="relative isolate h-28 bg-navy sm:h-32"><div className="bubble-field absolute inset-0 text-navy-line" /></div>
        <div className="px-5 pb-6 sm:px-8">
          <div className="-mt-10 flex flex-wrap items-end justify-between gap-4">
            <span aria-hidden="true" className="relative grid size-20 place-items-center rounded-full border-4 border-card bg-primary text-2xl font-bold text-primary-foreground">{initials(user.fullName)}</span>
            <LinkButton href="/dashboard/subscription" variant="outline" size="sm">Manage plan</LinkButton>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-3"><h1 className="text-2xl font-bold">{user.fullName}</h1><PlanBadge plan={access.plan} />{access.expiresAt && <span className="text-sm text-muted-foreground">until {formatDate(access.expiresAt)}</span>}</div>
          <dl className="mt-5 flex flex-wrap gap-x-10 gap-y-4 border-t pt-5">{facts.map((f) => <div key={f.label} className="flex items-start gap-2.5"><f.icon className="mt-0.5 size-4.5 text-muted-foreground" aria-hidden="true" /><div><dt className="text-xs text-muted-foreground">{f.label}</dt><dd className="text-sm font-medium break-all">{f.value}</dd></div></div>)}</dl>
        </div>
      </section>
      <section className="mt-10 grid gap-6 md:grid-cols-[1fr_1.6fr]">
        <div><h2 className="text-base font-semibold">Your details</h2><p className="mt-1 max-w-[36ch] text-sm text-muted-foreground">Your name is used in greetings. The target batch appears on your dashboard.</p></div>
        <ProfileForm fullName={user.fullName} targetBatch={user.targetBatch} />
      </section>
    </div>
  );
}
