import { Check, Minus } from "lucide-react";
import type { PlatformSettings } from "@/lib/validation";

/** Reads the live limits, so the plans shown always match what the server enforces. */
export function PlanTable({ s }: { s: PlatformSettings }) {
  const yes = <Check className="mx-auto size-5 text-correct-ink" aria-label="Included" />;
  const no = <Minus className="mx-auto size-5 text-muted-foreground" aria-label="Not included" />;
  const rows: [string, React.ReactNode, React.ReactNode][] = [
    ["Practice questions", `${s.freeDailyPracticeLimit} a day`, "Unlimited"],
    ["Full Mock Exams", `${s.freeMonthlyMockLimit} a month`, "Unlimited"],
    ["Quick Commute Runs", `${s.freeDailyCommuteLimit} a day`, "Unlimited"],
    ["Mistake Vault", `Latest ${s.freeVaultVisibleLimit}`, "Everything"],
    ["Vault retries", `${s.freeDailyRetryLimit} a day`, "Unlimited"],
    ["Score, subject table, answer review", yes, yes],
    ["Topic analytics, trends and insights", no, yes],
    ["AI weakness analysis", no, yes],
    ["AI study strategy", no, yes],
    ["Explain simply with AI", no, yes],
  ];
  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-card">
      <table className="w-full text-sm sm:text-[0.9375rem]">
        <thead><tr className="border-b text-left"><th className="p-3 font-medium text-muted-foreground sm:p-4">What you get</th><th className="w-[27%] p-3 text-center text-base font-semibold sm:p-4">Free</th><th className="w-[27%] bg-secondary/50 p-3 text-center text-base font-semibold sm:p-4">Pro</th></tr></thead>
        <tbody>{rows.map(([label, free, pro]) => <tr key={label} className="border-b last:border-0"><th scope="row" className="p-3 text-left font-normal sm:p-4">{label}</th><td className="p-3 text-center sm:p-4">{free}</td><td className="bg-secondary/50 p-3 text-center font-semibold sm:p-4">{pro}</td></tr>)}</tbody>
      </table>
    </div>
  );
}
