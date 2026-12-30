import type { Metadata } from "next";
import { Users } from "lucide-react";
import { UserTable } from "@/components/admin/tables";
import { EmptyState, FilterTabs, PageHeader, Pagination, readParams } from "@/components/common";
import { FilterBar } from "@/components/filter-bar";
import { adminUserQuerySchema } from "@/lib/validation";
import { listUsers } from "@/server/admin";
import { requireAdmin } from "@/server/auth";

export const metadata: Metadata = { title: "Users" };

export default async function AdminUsersPage({ searchParams }: PageProps<"/admin/users">) {
  await requireAdmin();
  const params = await readParams(searchParams);
  const data = await listUsers(adminUserQuerySchema.safeParse(params).data ?? { plan: "all", page: 1 });
  return (
    <>
      <PageHeader title="Users" description="Open a user to see their exams and manage their plan." />
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-3 [&>div]:mb-0"><FilterTabs label="Plan" path="/admin/users" params={params} name="plan" options={[{ value: "", label: "All users" }, { value: "FREE", label: "Free" }, { value: "PRO", label: "Pro" }]} /><FilterBar params={params} search="Search name or email" /></div>
      {data.items.length ? <UserTable rows={data.items} sortState={{ path: "/admin/users", params }} /> : <EmptyState icon={Users} title="No users match" />}
      <Pagination path="/admin/users" params={params} page={data.page} pages={data.pages} total={data.total} />
    </>
  );
}
