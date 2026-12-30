import { ClipboardList } from "lucide-react";
import { ExamTable } from "@/components/admin/tables";
import { EmptyState, LinkButton, PageHeader, Panel, Stat } from "@/components/common";
import { getOverview } from "@/server/admin";
import { requireAdmin } from "@/server/auth";
import { getSettings } from "@/server/settings";

export default async function AdminOverviewPage() {
  await requireAdmin();
  const [o, s] = await Promise.all([getOverview(), getSettings()]);
  const max = Math.max(1, ...o.questionsBySubject.map((x) => x.questions));
  return (
    <>
      <PageHeader title="Admin overview"><LinkButton href="/admin/questions">Manage questions</LinkButton></PageHeader>
      <div className="grid gap-4">
        {o.questions < s.fullMockQuestionCount && <p className="rounded-lg bg-review-soft p-3 text-review-ink">The bank holds {o.questions} active questions, but a Full Mock is set for {s.fullMockQuestionCount}. Mocks use every question once until you add more.</p>}
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Users" value={o.users} note={`${o.pro} Pro, ${o.free} Free`} />
          <Stat label="Active questions" value={o.questions} note={`${o.archived} archived`} />
          <Stat label="Exams submitted" value={o.exams} note={`${o.today} started today, ${o.running} running`} />
          <Stat label="Average score" value={o.averagePercentage === null ? "–" : `${o.averagePercentage.toFixed(1)}%`} />
        </dl>
        <Panel title="Questions by subject" action={<LinkButton href="/admin/subjects" variant="ghost" size="sm">Subjects</LinkButton>}>
          <ul className="grid gap-3">
            {o.questionsBySubject.map((x) => (
              <li key={x.name} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 sm:grid-cols-[18rem_1fr_2rem]">
                <span>{x.name}</span><span className="text-right font-semibold tabular-nums sm:order-last">{x.questions}</span>
                <div className="col-span-2 h-2 rounded-full bg-muted sm:col-span-1" aria-hidden="true"><div className="h-full rounded-full bg-primary" style={{ width: `${(x.questions / max) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
        </Panel>
        <h2 className="mt-2 text-lg font-semibold">Latest results</h2>
        {o.recent.length ? <ExamTable rows={o.recent} /> : <EmptyState icon={ClipboardList} title="No exams submitted yet" />}
      </div>
    </>
  );
}
