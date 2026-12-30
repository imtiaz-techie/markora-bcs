import { BreakdownTable, SubjectChart, TrendChart } from "@/components/charts";
import { AnswerReview } from "@/components/answer-review";
import { Panel, ProGate, Stat, Tag } from "@/components/common";
import { formatDateTime, formatDuration } from "@/lib/dates";
import { MODE_LABEL } from "@/lib/types";
import { cn } from "@/lib/utils";
import type { ResultDetail } from "@/server/results";

export function ResultView({ r, canExplain }: { r: ResultDetail; canExplain?: boolean }) {
  const total = r.correct + r.incorrect + r.unanswered;
  const parts = [
    { label: "Correct", n: r.correct, bar: "bg-correct", marks: `+${r.correct * r.correctMark}` },
    { label: "Wrong", n: r.incorrect, bar: "bg-wrong", marks: r.incorrect ? `−${r.incorrect * r.incorrectPenalty}` : "0" },
    { label: "Blank", n: r.unanswered, bar: "bg-blank", marks: "0" },
  ];
  return (
    <div className="grid gap-4">
      <section className="rounded-xl border bg-card p-5 sm:p-7">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h1 className="text-lg font-medium text-muted-foreground">{MODE_LABEL[r.mode]} result</h1>
            <p className="mt-1 font-heading text-4xl leading-none font-extrabold tabular-nums sm:text-6xl">{r.score}<span className="text-xl font-semibold text-muted-foreground sm:text-2xl"> / {r.totalMarks}</span></p>
          </div>
          <div className="shrink-0 text-right"><Tag tone={r.passed ? "good" : "bad"}>{r.passed ? "Pass" : "Fail"}</Tag><p className="mt-1 font-heading text-2xl font-bold tabular-nums">{r.percentage}%</p><p className="text-sm text-muted-foreground">Pass line {r.passPercentage}%</p></div>
        </div>
        <div className="mt-6 flex h-3 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">{parts.filter((p) => p.n).map((p) => <div key={p.label} className={p.bar} style={{ width: `${(p.n / total) * 100}%` }} />)}</div>
        <dl className="mt-4 grid grid-cols-3 gap-3">
          {parts.map((p) => <div key={p.label}><dt className="flex items-center gap-1.5 text-sm text-muted-foreground"><span className={cn("size-2.5 rounded-[3px]", p.bar)} aria-hidden="true" />{p.label}</dt><dd className="font-heading text-2xl font-bold tabular-nums">{p.n} <span className="text-base font-medium text-muted-foreground">({p.marks})</span></dd></div>)}
        </dl>
      </section>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Stat label="Time used" value={formatDuration(r.timeTakenSeconds)} note={`of ${formatDuration(r.durationSeconds)}`} />
        <Stat label="Average pace" value={formatDuration(r.timeTakenSeconds / total)} note="per question" />
        <Stat label="Submitted" value={<span className="text-lg sm:text-xl">{formatDateTime(r.submittedAt)}</span>} note={r.autoSubmitted ? "Automatically, when time ran out" : undefined} className="col-span-2 sm:col-span-1" />
      </dl>
      {r.pro && r.pro.insights.length > 0 && <Panel title="What stands out"><ul className="list-disc space-y-2 pl-5 marker:text-primary">{r.pro.insights.map((i) => <li key={i}>{i}</li>)}</ul></Panel>}
      <Panel title="By subject" description="Weakest first"><SubjectChart data={r.subjects} /><div className="mt-5"><BreakdownTable rows={r.subjects} label="Subject" /></div></Panel>
      {r.pro ? (
        <>
          <Panel title="By topic" description="Weakest first"><BreakdownTable rows={r.pro.topics} label="Topic" showSubject /></Panel>
          {r.pro.history.length > 1 && <Panel title="Compared with earlier exams" description="Up to and including this one"><TrendChart data={r.pro.history} passPercentage={r.passPercentage} /></Panel>}
        </>
      ) : <ProGate title="Topic marks, insights and trend">Pro shows which topics cost you marks and how this exam compares with earlier ones.</ProGate>}
      <Panel title="Answer review"><AnswerReview answers={r.answers} canExplain={canExplain} /></Panel>
    </div>
  );
}
