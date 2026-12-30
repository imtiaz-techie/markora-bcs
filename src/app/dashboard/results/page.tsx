import type { Metadata } from "next";
import { ChartColumn } from "lucide-react";
import { BreakdownTable, SubjectProgress } from "@/components/breakdown";
import { AnswerDonut, SubjectChart, TrendChart } from "@/components/charts";
import { EmptyState, LinkButton, PageHeader, Panel, ProGate, StatStrip } from "@/components/common";
import { requireUser } from "@/server/auth";
import { getPerformance } from "@/server/results";
import { getSettings } from "@/server/settings";
import { getAccess } from "@/server/subscriptions";

export const metadata: Metadata = { title: "Results & Analytics" };

export default async function ResultsPage() {
  const user = await requireUser();
  const [p, { isPro }, s] = await Promise.all([getPerformance(user.id), getAccess(user.id), getSettings()]);
  if (!p.examCount) {
    return <><PageHeader title="Results & Analytics" description="Marks by subject, topic and time." /><EmptyState icon={ChartColumn} title="Nothing to analyse yet" action={<LinkButton href="/dashboard/quick-run">Start a Quick Commute Run</LinkButton>}>Finish an exam to see how you do in each subject.</EmptyState></>;
  }
  const answered = p.totals.correct + p.totals.incorrect;
  const accuracy = answered ? Math.round((p.totals.correct / answered) * 100) : null;
  return (
    <>
      <PageHeader title="Results & Analytics" description={p.examCount > 20 ? "Based on your latest 20 exams." : "Based on all your exams."}><LinkButton href="/dashboard/history" variant="outline">Exam History</LinkButton></PageHeader>
      <div className="grid gap-4 xl:gap-5">
        <StatStrip items={[
          { label: "Exams", value: p.examCount }, { label: "Average score", value: `${p.average}%` }, { label: "Best score", value: `${p.best}%` },
          { label: "Right when answered", value: accuracy === null ? "–" : `${accuracy}%`, note: "Blanks not counted" },
        ]} />
        <div className="grid gap-4 lg:grid-cols-[1.7fr_1fr] xl:gap-5">
          <Panel title="Score trend" description="One point per exam, oldest first">
            {!isPro ? <ProGate title="See if your score is rising">Pro plots every exam against the pass line.</ProGate>
              : p.history.length > 1 ? <TrendChart data={p.history} passPercentage={s.passPercentage} className="h-72" /> : <p className="rounded-lg bg-muted p-4 text-muted-foreground">One exam so far, at {p.history[0].percentage}%. The trend line starts with your second.</p>}
          </Panel>
          <Panel title="All answers">
            <div className="flex flex-wrap items-center justify-center gap-6 lg:flex-col">
              <AnswerDonut {...p.totals}><span className="text-2xl leading-none font-bold tabular-nums">{answered + p.totals.unanswered}</span><span className="mt-1 text-xs text-muted-foreground">questions</span></AnswerDonut>
              <dl className="grid w-full max-w-56 gap-2 text-sm">{([["Correct", p.totals.correct, "bg-correct"], ["Wrong", p.totals.incorrect, "bg-wrong"], ["Blank", p.totals.unanswered, "bg-blank"]] as const).map(([l, n, c]) => <div key={l} className="flex items-center justify-between"><dt className="flex items-center gap-2"><span aria-hidden="true" className={`size-2.5 rounded-[3px] ${c}`} />{l}</dt><dd className="font-semibold tabular-nums">{n}</dd></div>)}</dl>
            </div>
          </Panel>
        </div>
        <Panel title="Subject performance" description={`Weakest first. The line on each bar is the ${s.passPercentage}% pass line.`}>
          <SubjectProgress rows={p.subjects} passPercentage={s.passPercentage} />
        </Panel>
        <div className="grid items-start gap-4 lg:grid-cols-2 xl:gap-5">
          <Panel title="Where the marks go"><SubjectChart data={p.subjects} /></Panel>
          <Panel title="The numbers"><BreakdownTable rows={p.subjects} label="Subject" passPercentage={s.passPercentage} compact /></Panel>
        </div>
        {isPro ? <Panel title="Topic performance" description="Weakest first"><BreakdownTable rows={p.topics} label="Topic" passPercentage={s.passPercentage} showSubject /></Panel>
          : <ProGate title="Topic analytics">See which topics inside each subject cost you marks.</ProGate>}
      </div>
    </>
  );
}
