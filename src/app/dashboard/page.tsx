import { ArrowRight, FileText } from "lucide-react";
import Link from "next/link";
import { TrendChart } from "@/components/charts";
import { EmptyState, LinkButton, PageHeader, Panel, Stat } from "@/components/common";
import { ResultList } from "@/components/result-list";
import { ResumeBanner } from "@/components/resume-banner";
import { formatDate } from "@/lib/dates";
import { requireUser } from "@/server/auth";
import { getRunningExam } from "@/server/exams";
import { listMistakes } from "@/server/mistakes";
import { getPracticeAllowance } from "@/server/practice";
import { getPerformance, listResults } from "@/server/results";
import { getSettings } from "@/server/settings";
import { getAccess } from "@/server/subscriptions";

export default async function OverviewPage() {
  const user = await requireUser();
  const access = await getAccess(user.id);
  const performance = await getPerformance(user.id);
  const [running, results, vault, practice, settings] = await Promise.all([
    getRunningExam(user.id), listResults(user.id), listMistakes(user.id, { status: "unmastered", page: 1 }), getPracticeAllowance(user.id, access.isPro), getSettings(),
  ]);
  const weakest = performance.subjects[0];
  return (
    <>
      <PageHeader title={`Hello, ${user.fullName.split(" ")[0]}`} description={`Preparing for the ${user.targetBatch} BCS. ${access.isPro ? `Pro until ${formatDate(access.expiresAt!)}.` : "You are on the Free plan."}`} />
      {running && <ResumeBanner exam={running} />}
      <div className="grid gap-4">
        <section className="grid gap-3 sm:grid-cols-2">
          {[
            { href: "/dashboard/mock-exam", title: "Full Mock Exam", note: `Up to ${settings.fullMockQuestionCount} questions, ${settings.fullMockDurationMinutes} minutes`, main: true },
            { href: "/dashboard/quick-run", title: "Quick Commute Run", note: `Up to ${settings.quickQuestionCount} questions, ${settings.quickDurationMinutes} minutes`, main: false },
          ].map((m) => (
            <Link key={m.href} href={m.href} className={`group flex items-center justify-between gap-4 rounded-xl border p-5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50 ${m.main ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:border-primary/50"}`}>
              <span><span className="block font-heading text-xl font-bold">{m.title}</span><span className={m.main ? "opacity-85" : "text-muted-foreground"}>{m.note}</span></span>
              <ArrowRight className="size-5 shrink-0 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
          ))}
        </section>
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Exams finished" value={performance.examCount} />
          <Stat label="Average score" value={performance.average === null ? "–" : `${performance.average}%`} note={performance.best === null ? "No exams yet" : `Best ${performance.best}%`} />
          <Stat label="Mistakes to master" value={vault.counts.unmastered} note={`${vault.counts.mastered} mastered`} />
          <Stat label="Practised today" value={practice.used} note={practice.limit === null ? "Unlimited on Pro" : `${practice.remaining} left today`} />
        </dl>
        {performance.examCount > 0 ? (
          <>
            {access.isPro && performance.history.length > 1 && <Panel title="Score trend" description="Your latest exams, oldest first"><TrendChart data={performance.history} passPercentage={settings.passPercentage} /></Panel>}
            {weakest && weakest.accuracy < 100 && (
              <Panel title={`Next: ${weakest.name}`} description={`Your weakest subject so far. ${weakest.correct} of ${weakest.total} correct.`} action={<LinkButton href="/dashboard/mistakes" variant="outline" size="sm">Open Mistake Vault</LinkButton>}>
                <div className="h-2 overflow-hidden rounded-full bg-muted" role="img" aria-label={`${weakest.accuracy}% accuracy`}><div className="h-full rounded-full bg-primary" style={{ width: `${weakest.accuracy}%` }} /></div>
              </Panel>
            )}
            <Panel title="Recent results" action={<LinkButton href="/dashboard/history" variant="ghost" size="sm">All exams</LinkButton>}><ResultList items={results.items.slice(0, 4)} /></Panel>
          </>
        ) : (
          <EmptyState icon={FileText} title="No results yet" action={<LinkButton href="/dashboard/quick-run">Start a Quick Commute Run</LinkButton>}>Finish one exam and your scores, weak subjects and mistakes will show up here.</EmptyState>
        )}
      </div>
    </>
  );
}
