import { CloudCheck, Hand, Timer, TrainFrontTunnel } from "lucide-react";
import { Bubble } from "@/components/brand";
import { NavyPanel, PageHeader, ProGate } from "@/components/common";
import { ResumeBanner } from "@/components/resume-banner";
import { StartExamButton } from "@/components/start-exam-button";
import { MODE_LABEL, type ExamModeKey } from "@/lib/types";
import { requireUser } from "@/server/auth";
import { db } from "@/server/db";
import { closeExpiredExams, getExamAllowance, getRunningExam } from "@/server/exams";
import { getSettings } from "@/server/settings";
import { getAccess } from "@/server/subscriptions";

/** Everything both exam start pages need, read once. */
async function loadIntro(mode: ExamModeKey) {
  const user = await requireUser();
  await closeExpiredExams(user.id);
  const { isPro } = await getAccess(user.id);
  const [s, bank, running, allowance] = await Promise.all([getSettings(), db.question.count({ where: { isActive: true } }), getRunningExam(user.id), getExamAllowance(user.id, mode, isPro)]);
  const configured = mode === "FULL_MOCK" ? s.fullMockQuestionCount : s.quickQuestionCount;
  return { s, bank, running, allowance, configured, minutes: mode === "FULL_MOCK" ? s.fullMockDurationMinutes : s.quickDurationMinutes, count: Math.min(configured, bank) };
}
type Intro = Awaited<ReturnType<typeof loadIntro>>;

function StartArea({ mode, d }: { mode: ExamModeKey; d: Intro }) {
  const { allowance: a, count } = d;
  if (d.running) return <p className="text-sm text-navy-muted">Finish the exam that is running before you start another.</p>;
  if (a.remaining === 0) return <p className="font-medium">You have used your free {mode === "FULL_MOCK" ? "mock for this month" : "run for today"}.</p>;
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
      <StartExamButton mode={mode} disabled={count === 0} />
      <p className="text-sm text-navy-muted">{count === 0 ? "The question bank is empty." : a.limit === null ? "Unlimited on Pro" : `${a.remaining} of ${a.limit} free left ${a.period === "month" ? "this month" : "today"}`}</p>
    </div>
  );
}
const Numbers = ({ d }: { d: Intro }) => (
  <dl className="grid grid-cols-3 gap-4">
    {[["Questions", d.count], ["Marks", d.count * d.s.correctMark], ["Minutes", d.minutes]].map(([l, v]) => <div key={l} className="flex flex-col-reverse justify-end gap-1"><dt className="text-sm text-navy-muted">{l}</dt><dd className="text-4xl font-bold tracking-tight tabular-nums sm:text-5xl">{v}</dd></div>)}
  </dl>
);
const Gate = ({ mode, d }: { mode: ExamModeKey; d: Intro }) => (!d.running && d.allowance.remaining === 0 ? <ProGate className="mt-4" title={mode === "FULL_MOCK" ? "Take another mock today" : "Take another run today"}>Pro has no limit on mocks or commute runs.</ProGate> : null);
const Marking = ({ d }: { d: Intro }) => (
  <dl className="grid grid-cols-3 gap-3 text-center">
    {[["Right", `+${d.s.correctMark}`, "bg-correct-soft text-correct-ink"], ["Wrong", `−${d.s.incorrectPenalty}`, "bg-wrong-soft text-wrong-ink"], ["Blank", "0", "bg-muted text-muted-foreground"]].map(([l, v, c]) => <div key={l} className={`flex flex-col-reverse rounded-lg py-3 ${c}`}><dt className="text-sm">{l}</dt><dd className="text-xl font-bold tabular-nums">{v}</dd></div>)}
  </dl>
);

/** Laid out like an admit card: the paper on the left, the instructions on the right. */
export async function MockExamIntro() {
  const [d, subjects] = await Promise.all([loadIntro("FULL_MOCK"), db.subject.findMany({ where: { topics: { some: { questions: { some: { isActive: true } } } } }, orderBy: { name: "asc" }, select: { id: true, name: true } })]);
  const rules = [
    "The clock starts when you press Start and does not pause, even if you close the page.",
    "Your answers save as you tap. When time runs out they are submitted for you.",
    `The pass line is ${d.s.passPercentage}%. This is a practice target set by the platform, not an official cut-off.`,
    ...(d.count < d.configured ? [`This exam is set for ${d.configured} questions, but the bank holds ${d.bank}. You get every one of them once, with no repeats.`] : []),
  ];
  return (
    <>
      <PageHeader title={MODE_LABEL.FULL_MOCK} description="The whole syllabus in one sitting. Find a desk and put your phone on silent." />
      {d.running && <ResumeBanner exam={d.running} />}
      <div className="grid items-start gap-8 lg:grid-cols-[1.15fr_1fr] lg:gap-12">
        <div>
          <NavyPanel className="sm:p-9"><Numbers d={d} /><div className="mt-9 border-t border-navy-line pt-7"><StartArea mode="FULL_MOCK" d={d} /></div></NavyPanel>
          <Gate mode="FULL_MOCK" d={d} />
          <h2 className="mt-8 text-base font-semibold">On the paper</h2>
          <ul className="mt-3 grid gap-x-8 sm:grid-cols-2">{subjects.map((x) => <li key={x.id} className="flex items-center gap-3 border-b py-2.5 text-sm"><span aria-hidden="true" className="size-2.5 rounded-full border-2 border-primary" />{x.name}</li>)}</ul>
        </div>
        <div>
          <h2 className="mb-3 text-base font-semibold">Marking</h2><Marking d={d} />
          <h2 className="mt-8 text-base font-semibold">Instructions</h2>
          <ol className="mt-1 divide-y">{rules.map((r, i) => <li key={r} className="flex gap-4 py-4 leading-relaxed"><Bubble className="size-7 text-xs">{i + 1}</Bubble><span>{r}</span></li>)}</ol>
        </div>
      </div>
    </>
  );
}

/** Start button first, within reach of a thumb. Everything else is secondary. */
export async function QuickRunIntro() {
  const d = await loadIntro("QUICK_COMMUTE");
  const points = [
    { icon: Hand, title: "One thumb is enough", body: "Next, flag and question sheet all sit at the bottom of the screen." },
    { icon: TrainFrontTunnel, title: "No signal, no panic", body: "Answers wait on your phone and are sent when you are back online." },
    { icon: Timer, title: "The clock keeps running", body: `Close the page and the ${d.minutes} minutes still count down. Whatever you saved is submitted at the end.` },
    { icon: CloudCheck, title: "Refresh is safe", body: "Your place on the clock and every saved answer come straight back." },
  ];
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={MODE_LABEL.QUICK_COMMUTE} description="A shorter exam for the bus, the queue or a lunch break." />
      {d.running && <ResumeBanner exam={d.running} />}
      <NavyPanel className="sm:p-9"><div className="grid gap-8 sm:grid-cols-[1fr_auto] sm:items-center"><Numbers d={d} /><StartArea mode="QUICK_COMMUTE" d={d} /></div></NavyPanel>
      <Gate mode="QUICK_COMMUTE" d={d} />
      <div className="mt-6"><Marking d={d} /></div>
      <ul className="mt-6 grid gap-x-10 sm:grid-cols-2">{points.map((p) => <li key={p.title} className="flex gap-4 border-b py-5"><p.icon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" /><div><h2 className="font-semibold">{p.title}</h2><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{p.body}</p></div></li>)}</ul>
      <p className="mt-5 text-sm text-muted-foreground">The pass line is {d.s.passPercentage}%, a practice target set by the platform.{d.count < d.configured && ` The bank holds ${d.bank} questions, so this run uses each of them once.`}</p>
    </div>
  );
}
