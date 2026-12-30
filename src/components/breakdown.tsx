import { Meter, Tag } from "@/components/common";
import { LEVEL_LABEL, performanceLevel } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import type { Breakdown } from "@/lib/types";

const TONE = { strong: "good", close: "warn", weak: "bad" } as const;

export function LevelTag({ accuracy, passPercentage }: { accuracy: number; passPercentage: number }) {
  const level = performanceLevel(accuracy, passPercentage);
  return <Tag tone={TONE[level]}>{LEVEL_LABEL[level]}</Tag>;
}

/** Accuracy per subject with the pass line marked on every bar. */
export function SubjectProgress({ rows, passPercentage }: { rows: Breakdown[]; passPercentage: number }) {
  return (
    <ul className="grid gap-x-10 gap-y-4 md:grid-cols-2">
      {rows.map((r) => (
        <li key={r.name} className="min-w-0">
          <div className="mb-2 flex items-center gap-2 text-sm">
            <span className="min-w-0 flex-1 truncate font-medium" title={r.name}>{r.name}</span>
            <LevelTag accuracy={r.accuracy} passPercentage={passPercentage} />
            <span className="w-10 text-right font-semibold tabular-nums">{r.accuracy}%</span>
          </div>
          <Meter value={r.accuracy} tone={TONE[performanceLevel(r.accuracy, passPercentage)]} mark={passPercentage} label={`${r.correct} of ${r.total} correct in ${r.name}`} />
        </li>
      ))}
    </ul>
  );
}

export function BreakdownTable({ rows, label, passPercentage, showSubject, compact }: { rows: Breakdown[]; label: string; passPercentage: number; showSubject?: boolean; /** Numbers only, for half-width panels. */ compact?: boolean }) {
  const num = "px-1.5 text-right sm:px-3";
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left text-xs text-muted-foreground">
            <th className="pb-2.5 pr-3 font-medium">{label}</th><th className={`${num} pb-2.5 font-medium`}>Correct</th><th className={`${num} pb-2.5 font-medium`}>Wrong</th><th className={`${num} pb-2.5 font-medium`}>Blank</th>
            <th className={cn("pb-2.5 pl-2 font-medium", compact ? "text-right" : "max-sm:text-right sm:w-44")}>Accuracy</th>{!compact && <th className="w-24 pb-2.5 pl-3 text-right font-medium max-md:hidden">Level</th>}
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {rows.map((r) => (
            <tr key={`${r.subject}/${r.name}`} className="border-b last:border-0">
              <th scope="row" className="py-3 pr-3 text-left font-medium">{r.name}{showSubject && <span className="block text-xs font-normal text-muted-foreground">{r.subject}</span>}</th>
              <td className={num}>{r.correct}</td><td className={num}>{r.incorrect}</td><td className={num}>{r.unanswered}</td>
              <td className="pl-2"><div className="flex items-center justify-end gap-3">{!compact && <Meter still value={r.accuracy} tone={TONE[performanceLevel(r.accuracy, passPercentage)]} mark={passPercentage} className="h-1.5 flex-1 max-sm:hidden" />}<span className="w-10 text-right font-semibold">{r.accuracy}%</span></div></td>
              {!compact && <td className="pl-3 text-right max-md:hidden"><LevelTag accuracy={r.accuracy} passPercentage={passPercentage} /></td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
