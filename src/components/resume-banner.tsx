import { LinkButton } from "@/components/common";
import { formatDateTime } from "@/lib/dates";
import { MODE_LABEL, type ExamModeKey } from "@/lib/types";

export function ResumeBanner({ exam }: { exam: { id: string; mode: ExamModeKey; expiresAt: Date } }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-review-soft p-4 text-review-ink">
      <p><strong className="font-semibold">{MODE_LABEL[exam.mode]} is running.</strong> It closes at {formatDateTime(exam.expiresAt)}.</p>
      <LinkButton href={`/exam/${exam.id}`} size="sm">Resume exam</LinkButton>
    </div>
  );
}
