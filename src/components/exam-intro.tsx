import { PageHeader, Panel, ProGate, Stat } from "@/components/common";
import { ResumeBanner } from "@/components/resume-banner";
import { StartExamButton } from "@/components/start-exam-button";
import { MODE_LABEL, type ExamModeKey } from "@/lib/types";
import { requireUser } from "@/server/auth";
import { db } from "@/server/db";
import { closeExpiredExams, getExamAllowance, getRunningExam } from "@/server/exams";
import { getSettings } from "@/server/settings";
import { getAccess } from "@/server/subscriptions";

export async function ExamIntro({ mode, description }: { mode: ExamModeKey; description: string }) {
  const user = await requireUser();
  await closeExpiredExams(user.id);
  const { isPro } = await getAccess(user.id);
  const [s, bank, running, allowance] = await Promise.all([getSettings(), db.question.count({ where: { isActive: true } }), getRunningExam(user.id), getExamAllowance(user.id, mode, isPro)]);
  const configured = mode === "FULL_MOCK" ? s.fullMockQuestionCount : s.quickQuestionCount;
  const minutes = mode === "FULL_MOCK" ? s.fullMockDurationMinutes : s.quickDurationMinutes;
  const count = Math.min(configured, bank);
  return (
    <>
      <PageHeader title={MODE_LABEL[mode]} description={description} />
      {running && <ResumeBanner exam={running} />}
      <dl className="mb-4 grid grid-cols-3 gap-3"><Stat label="Questions" value={count} /><Stat label="Marks" value={count * s.correctMark} /><Stat label="Minutes" value={minutes} /></dl>
      <Panel title="Before you start">
        <ul className="list-disc space-y-2 pl-5 marker:text-primary">
          <li>A right answer earns {s.correctMark}. A wrong answer costs {s.incorrectPenalty}. A blank costs nothing.</li>
          <li>The clock starts when you press Start and does not pause, even if you close the page.</li>
          <li>Your answers save as you tap. When time runs out they are submitted for you.</li>
          <li>The pass line is {s.passPercentage}%. This is a practice target set by the platform, not an official cut-off.</li>
          {count < configured && <li>This exam is set for {configured} questions, but the bank holds {bank}. You get every one of them once, with no repeats.</li>}
        </ul>
        <div className="mt-6">
          {running ? null : allowance.remaining === 0 ? (
            <ProGate title={`You have used your free ${mode === "FULL_MOCK" ? "mock for this month" : "run for today"}`}>Pro has no limit on mocks or commute runs.</ProGate>
          ) : (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <StartExamButton mode={mode} disabled={count === 0} />
              <p className="text-sm text-muted-foreground">{count === 0 ? "The question bank is empty." : allowance.limit === null ? "Unlimited on Pro." : `${allowance.remaining} of ${allowance.limit} free left ${allowance.period === "month" ? "this month" : "today"}.`}</p>
            </div>
          )}
        </div>
      </Panel>
    </>
  );
}
