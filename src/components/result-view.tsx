import { CircleCheck, CircleX, Clock, Gauge, Send } from "lucide-react";
import { AnswerReview } from "@/components/answer-review";
import { BreakdownTable, SubjectProgress } from "@/components/breakdown";
import { AnswerDonut, SubjectChart, TrendChart } from "@/components/charts";
import { NavyPanel, Panel, ProGate } from "@/components/common";
import { formatDateTime, formatDuration } from "@/lib/dates";
import { performanceLevel } from "@/lib/analytics";
import { MODE_LABEL } from "@/lib/types";
import { cn } from "@/lib/utils";
import type { ResultDetail } from "@/server/results";

/** Built from the stored result and answers only. `actions` are the student's next steps; admins see none. */
export function ResultView({ r, canExplain, actions }: { r: ResultDetail; canExplain?: boolean; actions?: React.ReactNode }) {
  const total = r.correct + r.incorrect + r.unanswered;
  const parts = [
    { label: "Correct", n: r.correct, bar: "bg-correct", marks: `+${r.correct * r.correctMark}` },
    { label: "Wrong", n: r.incorrect, bar: "bg-wrong", marks: r.incorrect ? `−${r.incorrect * r.incorrectPenalty}` : "0" },
    { label: "Blank", n: r.unanswered, bar: "bg-blank", marks: "0" },
  ];
  const away = Math.round(Math.abs(r.percentage - r.passPercentage) * 10) / 10;
  const strong = r.subjects.filter((s) => performanceLevel(s.accuracy, r.passPercentage) === "strong").reverse();
  const weak = r.subjects.filter((s) => performanceLevel(s.accuracy, r.passPercentage) === "weak");
  const Verdict = r.passed ? CircleCheck : CircleX;
  const facts = [
    { icon: Clock, label: "Time used", value: formatDuration(r.timeTakenSeconds), note: `of ${formatDuration(r.durationSeconds)}` },
    { icon: Gauge, label: "Average pace", value: formatDuration(r.timeTakenSeconds / total), note: "per question" },
    { icon: Send, label: "Submitted", value: formatDateTime(r.submittedAt), note: r.autoSubmitted ? "Automatically, when time ran out" : "By hand" },
  ];
  return (
    <div className="grid gap-4 xl:gap-5">
      <div className="grid gap-4 lg:grid-cols-[1.35fr_1fr] xl:gap-5">
        <NavyPanel className="flex flex-col justify-between gap-10 sm:p-9">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <h1 className="text-base font-medium text-navy-muted">{MODE_LABEL[r.mode]} result</h1>
            <p className={cn("flex items-center gap-1.5 rounded-full py-1.5 pr-3.5 pl-2.5 text-sm font-semibold", r.passed ? "bg-teal text-navy" : "bg-wrong text-white")}><Verdict className="size-4.5" aria-hidden="true" />{r.passed ? "Pass" : "Fail"}</p>
          </div>
          <div>
            <p className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
              <span className="text-7xl leading-[0.9] font-extrabold tracking-[-0.04em] tabular-nums sm:text-8xl">{r.score}<span className="text-2xl font-semibold tracking-tight text-navy-muted sm:text-3xl"> / {r.totalMarks}</span></span>
              <span className="text-3xl font-bold tracking-tight tabular-nums">{r.percentage}%</span>
            </p>
            <div className="relative mt-7" aria-hidden="true">
              <div className="h-2.5 overflow-hidden rounded-full bg-navy-line"><div className={cn("h-full origin-left animate-grow-x rounded-full", r.passed ? "bg-teal" : "bg-violet")} style={{ width: `${Math.min(100, Math.max(0, r.percentage))}%` }} /></div>
              <span className="absolute -top-1.5 h-5.5 w-0.5 rounded-full bg-navy-ink" style={{ left: `${r.passPercentage}%` }} />
            </div>
            <p className="mt-4 text-sm text-navy-muted">{away === 0 ? `Exactly on the ${r.passPercentage}% pass line.` : `${away} points ${r.percentage >= r.passPercentage ? "above" : "below"} the ${r.passPercentage}% pass line.`}</p>
          </div>
        </NavyPanel>

        <Panel title="How your answers split" className="flex flex-col">
          <div className="flex flex-1 flex-wrap items-center justify-center gap-x-8 gap-y-6">
            <AnswerDonut correct={r.correct} incorrect={r.incorrect} unanswered={r.unanswered}><span className="text-3xl leading-none font-bold tabular-nums">{total}</span><span className="mt-1 text-xs text-muted-foreground">questions</span></AnswerDonut>
            <dl className="grid min-w-40 flex-1 divide-y">
              {parts.map((p) => <div key={p.label} className="flex items-center gap-2.5 py-3"><dt className="flex flex-1 items-center gap-2.5 text-sm"><span className={cn("size-3 rounded-[4px]", p.bar)} aria-hidden="true" />{p.label}</dt><dd className="text-right tabular-nums"><span className="text-xl font-bold">{p.n}</span><span className="ml-2 inline-block w-10 text-sm text-muted-foreground">{p.marks}</span></dd></div>)}
            </dl>
          </div>
        </Panel>
      </div>

      {actions && <div className="flex flex-wrap gap-2.5">{actions}</div>}

      <dl className="grid overflow-hidden rounded-xl border bg-card shadow-card sm:grid-cols-3 sm:divide-x max-sm:divide-y">
        {facts.map((f) => <div key={f.label} className="flex items-start gap-3.5 p-5"><f.icon className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden="true" /><div><dt className="text-sm text-muted-foreground">{f.label}</dt><dd className="mt-0.5 font-semibold">{f.value}</dd><dd className="text-sm text-muted-foreground">{f.note}</dd></div></div>)}
      </dl>

      <Panel title="Summary">
        <div className="grid gap-x-12 gap-y-6 md:grid-cols-2">
          <div><h3 className="flex items-center gap-2 text-sm font-semibold text-correct-ink"><CircleCheck className="size-4.5" aria-hidden="true" />Working for you</h3>{strong.length ? <ul className="mt-2 divide-y">{strong.slice(0, 3).map((s) => <li key={s.name} className="flex justify-between gap-4 py-2.5"><span>{s.name}</span><span className="font-semibold tabular-nums">{s.accuracy}%</span></li>)}</ul> : <p className="mt-2 text-muted-foreground">No subject reached the pass line this time.</p>}</div>
          <div><h3 className="flex items-center gap-2 text-sm font-semibold text-wrong-ink"><CircleX className="size-4.5" aria-hidden="true" />Costing you marks</h3>{weak.length ? <ul className="mt-2 divide-y">{weak.slice(0, 3).map((s) => <li key={s.name} className="flex justify-between gap-4 py-2.5"><span>{s.name}</span><span className="font-semibold tabular-nums">{s.accuracy}%</span></li>)}</ul> : <p className="mt-2 text-muted-foreground">No subject fell far below the pass line.</p>}</div>
        </div>
        {r.pro && r.pro.insights.length > 0 && <ul className="mt-6 grid gap-3 border-t pt-5">{r.pro.insights.map((i) => <li key={i} className="flex gap-3 leading-relaxed"><span aria-hidden="true" className="mt-2 size-2 shrink-0 rounded-full bg-primary" />{i}</li>)}</ul>}
      </Panel>

      <Panel title="Subject performance" description={`Weakest first. The line on each bar is the ${r.passPercentage}% pass line.`}><SubjectProgress rows={r.subjects} passPercentage={r.passPercentage} /></Panel>
      <div className={cn("grid items-start gap-4 xl:gap-5", r.pro && r.pro.history.length > 1 && "lg:grid-cols-2")}>
        <Panel title="Answers by subject"><SubjectChart data={r.subjects} /></Panel>
        {r.pro && r.pro.history.length > 1 && <Panel title="Compared with earlier exams" description="Up to and including this one"><TrendChart data={r.pro.history} passPercentage={r.passPercentage} className="h-80" /></Panel>}
      </div>
      {r.pro ? <Panel id="main-topics" title="Topic performance" description="Weakest first"><BreakdownTable rows={r.pro.topics} label="Topic" passPercentage={r.passPercentage} showSubject /></Panel>
        : <ProGate title="Topic marks, insights and trend">Pro shows which topics cost you marks and how this exam compares with earlier ones.</ProGate>}
      <Panel title="Answer review" id="review"><AnswerReview answers={r.answers} canExplain={canExplain} /></Panel>
    </div>
  );
}
