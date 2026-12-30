import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { Tag } from "@/components/common";
import { formatDateTime, formatDuration } from "@/lib/dates";
import { MODE_LABEL } from "@/lib/types";
import type { listResults } from "@/server/results";

export function ResultList({ items }: { items: Awaited<ReturnType<typeof listResults>>["items"] }) {
  return (
    <ul className="divide-y">
      {items.map((r) => (
        <li key={r.id}>
          <Link href={`/dashboard/results/${r.id}`} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-3 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50">
            <span className="min-w-0 flex-1">
              <span className="block font-medium">{MODE_LABEL[r.mode]}</span>
              <span className="block text-sm text-muted-foreground">{formatDateTime(r.submittedAt)}, {formatDuration(r.timeTakenSeconds)}{r.autoSubmitted && ", time ran out"}</span>
              <span className="block text-sm text-muted-foreground">{r.correct} right, {r.incorrect} wrong, {r.unanswered} blank</span>
            </span>
            <span className="text-right"><span className="block font-heading text-lg font-bold tabular-nums">{r.score}/{r.totalMarks}</span><Tag tone={r.passed ? "good" : "bad"}>{r.passed ? "Pass" : "Fail"} {r.percentage}%</Tag></span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
