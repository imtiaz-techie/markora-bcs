import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { Tag } from "@/components/common";
import { formatDate, formatDateTime, formatDuration } from "@/lib/dates";
import { MODE_LABEL } from "@/lib/types";
import type { listResults } from "@/server/results";

type Items = Awaited<ReturnType<typeof listResults>>["items"];
const row = "group -mx-2 flex items-center gap-4 rounded-lg px-2 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50";

function Split({ r }: { r: Items[number] }) {
  const total = r.correct + r.incorrect + r.unanswered;
  return (
    <span className="flex h-2 w-full gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
      {[[r.correct, "bg-correct"], [r.incorrect, "bg-wrong"], [r.unanswered, "bg-blank/50"]].map(([n, c]) => Number(n) > 0 && <span key={c} className={String(c)} style={{ width: `${(Number(n) / total) * 100}%` }} />)}
    </span>
  );
}

/** Short version for the overview. */
export function RecentResults({ items }: { items: Items }) {
  return (
    <ul className="-my-2">
      {items.map((r) => (
        <li key={r.id}>
          <Link href={`/dashboard/results/${r.id}`} className={`${row} py-3`}>
            <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{MODE_LABEL[r.mode]}</span><span className="block text-xs text-muted-foreground">{formatDate(r.submittedAt)}</span></span>
            <span className="text-right text-sm font-semibold tabular-nums">{r.percentage}%<span className={`block text-xs font-medium ${r.passed ? "text-correct-ink" : "text-wrong-ink"}`}>{r.passed ? "Pass" : "Fail"}</span></span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Full history, grouped by month. */
export function ResultHistory({ items }: { items: Items }) {
  const months = new Map<string, Items>();
  for (const r of items) {
    const key = formatDate(r.submittedAt).split(" ").slice(1).join(" ");
    months.set(key, [...(months.get(key) ?? []), r]);
  }
  return (
    <div className="space-y-8">
      {[...months].map(([month, list]) => (
        <section key={month} className="grid gap-3 lg:grid-cols-[7rem_1fr] lg:gap-6">
          <h2 className="pt-1 text-sm font-semibold lg:pt-5">{month}</h2>
          <ul className="divide-y overflow-hidden rounded-xl border bg-card shadow-card">
            {list.map((r) => (
              <li key={r.id}>
                <Link href={`/dashboard/results/${r.id}`} className="group grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-3 px-4 py-4 outline-none hover:bg-muted/60 focus-visible:bg-muted sm:px-5 md:grid-cols-[1.2fr_1.3fr_8.5rem_1rem]">
                  <span className="min-w-0"><span className="block font-semibold">{MODE_LABEL[r.mode]}</span><span className="block text-sm text-muted-foreground">{formatDateTime(r.submittedAt)}</span></span>
                  <span className="text-right md:order-3"><span className="block text-lg leading-tight font-bold tabular-nums">{r.score}<span className="text-sm font-medium text-muted-foreground"> / {r.totalMarks}</span></span><Tag tone={r.passed ? "good" : "bad"} className="mt-1">{r.passed ? "Pass" : "Fail"} {r.percentage}%</Tag></span>
                  <span className="col-span-2 md:order-2 md:col-span-1"><Split r={r} /><span className="mt-2 block text-xs text-muted-foreground tabular-nums">{r.correct} right, {r.incorrect} wrong, {r.unanswered} blank in {formatDuration(r.timeTakenSeconds)}{r.autoSubmitted && ", time ran out"}</span></span>
                  <ChevronRight className="order-4 size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 max-md:hidden" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

