import type { Metadata } from "next";
import { ChartColumn } from "lucide-react";
import { BreakdownTable, SubjectChart, TrendChart } from "@/components/charts";
import { EmptyState, LinkButton, PageHeader, Panel, ProGate, Stat } from "@/components/common";
import { requireUser } from "@/server/auth";
import { getPerformance } from "@/server/results";
import { getSettings } from "@/server/settings";
import { getAccess } from "@/server/subscriptions";

export const metadata: Metadata = { title: "Results & Analytics" };

export default async function ResultsPage() {
  const user = await requireUser();
  const [p, { isPro }, s] = await Promise.all([getPerformance(user.id), getAccess(user.id), getSettings()]);
  if (!p.examCount) {
    return <><PageHeader title="Results & Analytics" /><EmptyState icon={ChartColumn} title="Nothing to analyse yet" action={<LinkButton href="/dashboard/quick-run">Start a Quick Commute Run</LinkButton>}>Finish an exam to see how you do in each subject.</EmptyState></>;
  }
  const answered = p.totals.correct + p.totals.incorrect;
  return (
    <>
      <PageHeader title="Results & Analytics" description={p.examCount > 20 ? "Based on your latest 20 exams." : "Based on all your exams."}><LinkButton href="/dashboard/history" variant="outline">Exam History</LinkButton></PageHeader>
      <div className="grid gap-4">
        <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Exams" value={p.examCount} />
          <Stat label="Average score" value={`${p.average}%`} />
          <Stat label="Best score" value={`${p.best}%`} />
          <Stat label="Right when answered" value={answered ? `${Math.round((p.totals.correct / answered) * 100)}%` : "–"} note="Blanks not counted" />
        </dl>
        <Panel title="By subject" description="Weakest first"><SubjectChart data={p.subjects} /><div className="mt-5"><BreakdownTable rows={p.subjects} label="Subject" /></div></Panel>
        {isPro ? (
          <>
            <Panel title="Score trend" description="One point per exam, oldest first"><TrendChart data={p.history} passPercentage={s.passPercentage} /></Panel>
            <Panel title="By topic" description="Weakest first"><BreakdownTable rows={p.topics} label="Topic" showSubject /></Panel>
          </>
        ) : <ProGate title="Topic analytics and score trend">See which topics inside each subject cost you marks, and whether your score is rising.</ProGate>}
      </div>
    </>
  );
}
