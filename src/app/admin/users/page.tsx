import type { Metadata } from "next";
import { Users } from "lucide-react";
import { UserTable } from "@/components/admin/tables";
import { EmptyState, PageHeader, Pagination, readParams } from "@/components/common";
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
      <FilterBar params={params} search="Search name or email" choices={[{ name: "plan", label: "Plan", options: [{ value: "", label: "All plans" }, { value: "FREE", label: "Free" }, { value: "PRO", label: "Pro" }] }]} />
      {data.items.length ? <UserTable rows={data.items} /> : <EmptyState icon={Users} title="No users match" />}
      <Pagination path="/admin/users" params={params} page={data.page} pages={data.pages} />
    </>
  );
}
