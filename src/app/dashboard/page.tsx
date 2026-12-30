import { ArrowRight, BookOpenCheck, Bus, ChartColumn, ClipboardCheck, FileText, Sparkles, Target, Timer, Vault } from "lucide-react";
import Link from "next/link";
import { SubjectProgress } from "@/components/breakdown";
import { TrendChart } from "@/components/charts";
import { EmptyState, LinkButton, Meter, NavyPanel, PageHeader, Panel, PlanBadge, ProGate, StatCard, Tag } from "@/components/common";
import { RecentResults } from "@/components/result-list";
import { ResumeBanner } from "@/components/resume-banner";
import { formatDate } from "@/lib/dates";
import { requireUser } from "@/server/auth";
import { getRunningExam } from "@/server/exams";
import { listMistakes } from "@/server/mistakes";
import { countPractised, getPracticeAllowance } from "@/server/practice";
import { getPerformance, listResults } from "@/server/results";
import { getSettings } from "@/server/settings";
import { getAccess } from "@/server/subscriptions";

const greeting = () => {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", hour: "numeric", hourCycle: "h23" }).format(new Date()));
  return hour < 5 ? "Up late" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
};

export default async function OverviewPage() {
  const user = await requireUser();
  const access = await getAccess(user.id);
  const performance = await getPerformance(user.id);
  const [running, results, vault, practice, practised, s] = await Promise.all([
    getRunningExam(user.id), listResults(user.id), listMistakes(user.id, { status: "unmastered", page: 1 }), getPracticeAllowance(user.id, access.isPro), countPractised(user.id), getSettings(),
  ]);
  const started = performance.examCount > 0;
  const weak = performance.subjects.filter((x) => x.accuracy < 100).slice(0, 3);
  const mastery = vault.counts.all ? Math.round((vault.counts.mastered / vault.counts.all) * 100) : null;
  const [previous, latest] = performance.history.slice(-2).map((h) => h.percentage);
  // Comparing exams is a Pro feature, and needs two of them.
  const trend = access.isPro && latest !== undefined ? Math.round((latest - previous) * 10) / 10 : null;
  const actions = [
    { href: "/dashboard/mock-exam", title: "Start Full Mock Exam", note: `Up to ${s.fullMockQuestionCount} questions, ${s.fullMockDurationMinutes} min`, icon: Timer },
    { href: "/dashboard/quick-run", title: "Quick Commute Run", note: `Up to ${s.quickQuestionCount} questions, ${s.quickDurationMinutes} min`, icon: Bus },
    { href: "/dashboard/practice", title: "Practice questions", note: practice.limit === null ? `${practice.used} done today` : `${practice.remaining} left today`, icon: BookOpenCheck },
    { href: "/dashboard/mistakes", title: "Review mistakes", note: `${vault.counts.unmastered} to master`, icon: Vault },
  ];
  return (
    <>
      <PageHeader title={`${greeting()}, ${user.fullName.split(" ")[0]}`} meta={<><Tag tone="teal"><Target aria-hidden="true" />{user.targetBatch} BCS</Tag><PlanBadge plan={access.plan} /></>}
        description={running ? undefined : started ? `Your last exam was on ${formatDate(results.items[0].submittedAt)}.` : "Take one exam and this page fills with your own numbers."}>
        <LinkButton href="/dashboard/practice" variant="outline">Practice</LinkButton><LinkButton href="/dashboard/mock-exam">Start a mock</LinkButton>
      </PageHeader>
      {running && <ResumeBanner exam={running} />}

      <dl className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard icon={ClipboardCheck} label="Total exams" value={performance.examCount} note={performance.best === null ? "None yet" : `Best score ${performance.best}%`} />
        <StatCard icon={ChartColumn} accent="teal" label="Average score" value={performance.average === null ? "–" : `${performance.average}%`} trend={trend} note={trend ? "Latest exam against the one before" : `Pass line ${s.passPercentage}%`} />
        <StatCard icon={BookOpenCheck} accent="amber" label="Questions practiced" value={practised} note={practice.limit === null ? `${practice.used} today` : `${practice.used} of ${practice.limit} today`} />
        <StatCard icon={Target} accent="slate" label="Mistakes mastered" value={mastery === null ? "–" : `${mastery}%`} note={mastery === null ? "Nothing in the vault" : `${vault.counts.mastered} of ${vault.counts.all}`} />
      </dl>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-[1fr_20.5rem] xl:mt-5 xl:gap-5">
        <div className="grid min-w-0 gap-4 xl:gap-5">
          {!started ? (
            <EmptyState icon={FileText} title="No results yet" className="py-20" action={<LinkButton href="/dashboard/quick-run">Start a Quick Commute Run</LinkButton>}>Finish one exam and your scores, weak subjects and mistakes will show up here.</EmptyState>
          ) : (
            <>
              <Panel title="Performance overview" description={performance.examCount > 20 ? "Your latest 20 exams, oldest first" : "Score per exam, oldest first"} action={<LinkButton href="/dashboard/results" variant="ghost" size="sm">Full analytics</LinkButton>}>
                {!access.isPro ? <ProGate title="Score trend">Pro plots every exam against the pass line, so you can see if you are climbing.</ProGate>
                  : performance.history.length > 1 ? <TrendChart data={performance.history} passPercentage={s.passPercentage} className="h-72" />
                    : <p className="rounded-lg bg-muted p-4 text-muted-foreground">One exam so far, at {performance.history[0].percentage}%. The trend line starts with your second.</p>}
              </Panel>
              <Panel title="Subject performance" description={`Weakest first. The line on each bar is the ${s.passPercentage}% pass line.`}><SubjectProgress rows={performance.subjects} passPercentage={s.passPercentage} /></Panel>
            </>
          )}
        </div>

        <div className="grid min-w-0 gap-4 max-lg:order-first md:max-lg:grid-cols-2 xl:gap-5">
          <nav aria-label="Quick actions" className="overflow-hidden rounded-xl border bg-card shadow-card">
            <h2 className="px-5 pt-5 pb-2 text-base font-semibold">Quick actions</h2>
            <ul className="p-2 pt-0">
              {actions.map((a, i) => (
                <li key={a.href}>
                  <Link href={a.href} className="group flex items-center gap-3.5 rounded-lg px-3 py-2.5 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50">
                    <span className={`grid size-10 shrink-0 place-items-center rounded-lg ${i === 0 ? "bg-primary text-primary-foreground" : "bg-muted text-foreground group-hover:bg-card"}`}><a.icon className="size-4.5" aria-hidden="true" /></span>
                    <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{a.title}</span><span className="block text-xs text-muted-foreground">{a.note}</span></span>
                    <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <NavyPanel className="p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-base font-semibold"><Sparkles className="size-4.5 text-violet" aria-hidden="true" />Study insights</h2>
            {weak.length ? (
              <>
                <p className="mt-2 text-sm leading-relaxed text-navy-muted">Start with <strong className="font-semibold text-navy-ink">{weak[0].name}</strong>. You got {weak[0].correct} of {weak[0].total} right.</p>
                <ul className="mt-5 grid gap-4">{weak.map((w) => <li key={w.name}><p className="mb-1.5 flex justify-between gap-3 text-sm"><span className="truncate">{w.name}</span><span className="font-semibold tabular-nums">{w.accuracy}%</span></p><Meter value={w.accuracy} track="bg-navy-line" className="h-1.5" /></li>)}</ul>
              </>
            ) : <p className="mt-2 text-sm leading-relaxed text-navy-muted">{started ? "Full marks in every subject so far. Try a Full Mock to stretch it." : "After your first exam, your weakest subjects are listed here."}</p>}
            <LinkButton href="/dashboard/assistant" className="mt-6 w-full bg-navy-raised text-navy-ink shadow-none hover:bg-navy-line dark:hover:bg-navy-line">{access.isPro ? "Open AI assistant" : "See what the assistant does"}</LinkButton>
          </NavyPanel>

          {started && <Panel title="Recent activity" className="p-5 sm:p-5 md:max-lg:col-span-2" action={<LinkButton href="/dashboard/history" variant="ghost" size="sm" className="-mt-1.5">All exams</LinkButton>}><RecentResults items={results.items.slice(0, 4)} /></Panel>}
        </div>
      </div>
    </>
  );
}
