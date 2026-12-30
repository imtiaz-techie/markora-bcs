import type { Metadata } from "next";
import { Crown } from "lucide-react";
import { PlanActions } from "@/components/admin/plan-actions";
import { UserTable } from "@/components/admin/tables";
import { EmptyState, FilterTabs, LinkButton, PageHeader, Pagination, readParams } from "@/components/common";
import { FilterBar } from "@/components/filter-bar";
import { adminUserQuerySchema } from "@/lib/validation";
import { listUsers } from "@/server/admin";
import { requireAdmin } from "@/server/auth";
import { getSettings } from "@/server/settings";

export const metadata: Metadata = { title: "Subscriptions" };

export default async function AdminSubscriptionsPage({ searchParams }: PageProps<"/admin/subscriptions">) {
  await requireAdmin();
  const params = await readParams(searchParams);
  const [data, s] = await Promise.all([listUsers(adminUserQuerySchema.safeParse(params).data ?? { plan: "all", page: 1 }), getSettings()]);
  return (
    <>
      <PageHeader title="Subscriptions" description={`Pro is ৳${s.proPriceBdt} for ${s.proDurationDays} days.`}><LinkButton href="/admin/settings" variant="outline">Change plan settings</LinkButton></PageHeader>
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-3 [&>div]:mb-0"><FilterTabs label="Plan" path="/admin/subscriptions" params={params} name="plan" options={[{ value: "", label: "All plans" }, { value: "FREE", label: "Free" }, { value: "PRO", label: "Pro" }]} /><FilterBar params={params} search="Search name or email" /></div>
      {data.items.length ? <UserTable rows={data.items} sortState={{ path: "/admin/subscriptions", params }} actions={(u) => <PlanActions userId={u.id} name={u.fullName} isPro={u.plan === "PRO"} defaultDays={s.proDurationDays} />} /> : <EmptyState icon={Crown} title="No users match" />}
      <Pagination path="/admin/subscriptions" params={params} page={data.page} pages={data.pages} total={data.total} />
    </>
  );
}
