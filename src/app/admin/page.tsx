import { ClipboardList, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { ExamTable } from "@/components/admin/tables";
import { ActivityChart } from "@/components/charts";
import { EmptyState, LinkButton, Meter, PageHeader, Panel, SectionHeader, StatStrip } from "@/components/common";
import { getOverview } from "@/server/admin";
import { requireAdmin } from "@/server/auth";
import { getSettings } from "@/server/settings";

export default async function AdminOverviewPage() {
  await requireAdmin();
  const [o, s] = await Promise.all([getOverview(), getSettings()]);
  const max = Math.max(1, ...o.questionsBySubject.map((x) => x.questions));
  const proShare = o.users ? Math.round((o.pro / o.users) * 100) : 0;
  return (
    <>
      <PageHeader title="Platform overview"><LinkButton href="/admin/settings" variant="outline">Configuration</LinkButton><LinkButton href="/admin/questions">Manage questions</LinkButton></PageHeader>
      <div className="grid grid-cols-1 gap-4 xl:gap-5">
        {o.questions < s.fullMockQuestionCount && <p className="flex items-start gap-3 rounded-xl bg-review-soft px-4 py-3 text-sm text-review-ink"><TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />The bank holds {o.questions} active questions, but a Full Mock is set for {s.fullMockQuestionCount}. Mocks use every question once until you add more.</p>}
        <StatStrip items={[
          { label: "Users", value: o.users, note: `${o.pro} on Pro` },
          { label: "Exams submitted", value: o.exams, note: `${o.today} started today` },
          { label: "Running now", value: o.running, note: "Live sessions" },
          { label: "Average score", value: o.averagePercentage === null ? "–" : `${o.averagePercentage.toFixed(1)}%`, note: "All exams" },
          { label: "Pass rate", value: o.passRate === null ? "–" : `${o.passRate}%`, note: "All exams" },
          { label: "Active questions", value: o.questions, note: `${o.archived} archived` },
        ]} />
        <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] xl:gap-5">
          <Panel title="Activity" description="Last 14 days, Bangladesh time"><ActivityChart data={o.activity} /></Panel>
          <Panel title="Subscriptions" action={<LinkButton href="/admin/subscriptions" variant="ghost" size="sm">Manage</LinkButton>}>
            <p className="flex items-baseline gap-2"><span className="text-3xl font-bold tracking-tight tabular-nums">{proShare}%</span><span className="text-sm text-muted-foreground">of users are on Pro</span></p>
            <Meter className="mt-4 h-2.5" value={proShare} />
            <dl className="mt-4 divide-y text-sm">{([["Pro", o.pro, "bg-primary", "PRO"], ["Free", o.free, "bg-muted ring-1 ring-input ring-inset", "FREE"]] as const).map(([l, n, c, plan]) => <div key={l} className="flex items-center justify-between py-2.5"><dt className="flex items-center gap-2.5"><span aria-hidden="true" className={`size-2.5 rounded-[3px] ${c}`} /><Link href={`/admin/users?plan=${plan}`} className="hover:underline">{l}</Link></dt><dd className="font-semibold tabular-nums">{n}</dd></div>)}</dl>
          </Panel>
        </div>
        <div className="min-w-0">
          <SectionHeader title="Latest results" className="mb-3" action={<LinkButton href="/admin/results" variant="ghost" size="sm">All results</LinkButton>} />
          {o.recent.length ? <ExamTable rows={o.recent} /> : <EmptyState icon={ClipboardList} title="No exams submitted yet" />}
        </div>
        <Panel title="Question bank" description="Active questions by subject" action={<LinkButton href="/admin/subjects" variant="ghost" size="sm">Subjects</LinkButton>}>
          <ul className="grid gap-x-10 gap-y-3.5 text-sm sm:grid-cols-2 xl:grid-cols-3">{o.questionsBySubject.map((x) => <li key={x.name}><p className="mb-1.5 flex justify-between gap-3"><span className="truncate">{x.name}</span><span className="font-semibold tabular-nums">{x.questions}</span></p><Meter value={(x.questions / max) * 100} className="h-1.5" /></li>)}</ul>
        </Panel>
      </div>
    </>
  );
}
