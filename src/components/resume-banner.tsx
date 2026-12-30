import { ArrowRight, Timer } from "lucide-react";
import { LinkButton } from "@/components/common";
import { formatDateTime } from "@/lib/dates";
import { MODE_LABEL, type ExamModeKey } from "@/lib/types";

export function ResumeBanner({ exam }: { exam: { id: string; mode: ExamModeKey; expiresAt: Date } }) {
  return (
    <div className="mb-6 flex flex-wrap items-center gap-x-4 gap-y-3 rounded-xl border border-review/40 bg-review-soft p-4 text-review-ink">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-review text-navy"><Timer className="size-5" aria-hidden="true" /></span>
      <p className="min-w-48 flex-1"><strong className="block font-semibold">{MODE_LABEL[exam.mode]} is running</strong><span className="text-sm">It closes at {formatDateTime(exam.expiresAt)}.</span></p>
      <LinkButton href={`/exam/${exam.id}`}>Resume exam<ArrowRight aria-hidden="true" /></LinkButton>
    </div>
  );
}
