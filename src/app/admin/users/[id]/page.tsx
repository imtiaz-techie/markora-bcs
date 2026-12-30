import type { Metadata } from "next";
import { ClipboardList } from "lucide-react";
import { notFound } from "next/navigation";
import { PlanActions } from "@/components/admin/plan-actions";
import { ExamTable } from "@/components/admin/tables";
import { EmptyState, PageHeader, Panel, Stat, Tag } from "@/components/common";
import { formatDate } from "@/lib/dates";
import { getUserDetail } from "@/server/admin";
import { requireAdmin } from "@/server/auth";
import { ApiError } from "@/server/errors";
import { getSettings } from "@/server/settings";

export const metadata: Metadata = { title: "User" };

export default async function AdminUserPage({ params }: PageProps<"/admin/users/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const d = await getUserDetail(id).catch((e) => { if (e instanceof ApiError && e.status === 404) notFound(); throw e; });
  const { proDurationDays } = await getSettings();
  return (
    <>
      <PageHeader title={d.user.fullName} description={d.user.email}><PlanActions userId={id} name={d.user.fullName} isPro={d.access.isPro} defaultDays={proDurationDays} /></PageHeader>
      <div className="grid gap-4">
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Plan" value={d.access.isPro ? "Pro" : "Free"} note={d.access.expiresAt ? `Until ${formatDate(d.access.expiresAt)}` : undefined} />
          <Stat label="Target batch" value={d.user.targetBatch} /><Stat label="Mistakes" value={d.vault} note={`${d.mastered} mastered`} /><Stat label="Joined" value={<span className="text-xl">{formatDate(d.user.createdAt)}</span>} note={d.user.role === "ADMIN" ? "Administrator" : undefined} />
        </dl>
        <h2 className="mt-2 text-lg font-semibold">Exam history</h2>
        {d.exams.length ? <ExamTable rows={d.exams} hideUser /> : <EmptyState icon={ClipboardList} title="No exams taken yet" />}
        {d.subscriptions.length > 0 && <Panel title="Pro history"><ul className="divide-y">{d.subscriptions.map((s) => <li key={s.id} className="flex justify-between gap-3 py-2.5"><span>{formatDate(s.startsAt)} to {formatDate(s.expiresAt)}</span><Tag tone={s.status === "ACTIVE" ? "good" : "neutral"}>{s.status === "ACTIVE" ? "Active" : s.status === "EXPIRED" ? "Expired" : "Cancelled"}</Tag></li>)}</ul></Panel>}
      </div>
    </>
  );
}
