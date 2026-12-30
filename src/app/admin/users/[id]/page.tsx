import type { Metadata } from "next";
import { ChevronLeft, ClipboardList } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PlanActions } from "@/components/admin/plan-actions";
import { ExamTable } from "@/components/admin/tables";
import { EmptyState, PlanBadge, SectionHeader, StatStrip, Tag } from "@/components/common";
import { initials } from "@/components/shell/nav-config";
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
      <Link href="/admin/users" className="mb-4 inline-flex items-center gap-1 rounded-md py-1 text-sm font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"><ChevronLeft className="size-4" aria-hidden="true" />Users</Link>
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-full bg-navy text-lg font-bold text-navy-ink dark:bg-navy-line">{initials(d.user.fullName)}</span>
        <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2.5"><h1 className="text-2xl font-bold">{d.user.fullName}</h1><PlanBadge plan={d.access.plan} />{d.user.role === "ADMIN" && <Tag tone="warn">Admin</Tag>}</div><p className="break-all text-muted-foreground">{d.user.email}</p></div>
        <PlanActions userId={id} name={d.user.fullName} isPro={d.access.isPro} defaultDays={proDurationDays} />
      </div>
      <StatStrip items={[
        { label: "Plan", value: d.access.isPro ? "Pro" : "Free", note: d.access.expiresAt ? `Until ${formatDate(d.access.expiresAt)}` : "No end date" },
        { label: "Target batch", value: d.user.targetBatch }, { label: "Exams", value: d.exams.length }, { label: "Mistakes", value: d.vault, note: `${d.mastered} mastered` }, { label: "Joined", value: formatDate(d.user.createdAt) },
      ]} />
      <div className="mt-8 grid items-start gap-8 xl:grid-cols-[1fr_20rem]">
        <div className="min-w-0"><SectionHeader title="Exam history" className="mb-3" />{d.exams.length ? <ExamTable rows={d.exams} hideUser /> : <EmptyState icon={ClipboardList} title="No exams taken yet" />}</div>
        <div><SectionHeader title="Pro history" className="mb-3" />{d.subscriptions.length ? <ul className="divide-y border-y text-sm">{d.subscriptions.map((s) => <li key={s.id} className="flex items-center justify-between gap-3 py-3"><span>{formatDate(s.startsAt)} to {formatDate(s.expiresAt)}</span><Tag tone={s.status === "ACTIVE" ? "good" : "neutral"}>{s.status === "ACTIVE" ? "Active" : s.status === "EXPIRED" ? "Expired" : "Cancelled"}</Tag></li>)}</ul> : <p className="border-y py-3 text-sm text-muted-foreground">No Pro periods yet.</p>}</div>
      </div>
    </>
  );
}
