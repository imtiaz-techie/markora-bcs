import { redirect } from "next/navigation";
import { Bubble, Logo } from "@/components/brand";
import { MASTERY_STREAK } from "@/lib/mastery";
import { getCurrentUser } from "@/server/auth";
import { getSettings } from "@/server/settings";

/** Letters a candidate would fill in on a real sheet, drawn as a quiet pattern beside the form. */
const SHEET = ["B", "D", "A", "C", "B", "A", "D"];

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getCurrentUser()) redirect("/dashboard");
  const s = await getSettings();
  return (
    <div className="flex flex-1 lg:grid lg:grid-cols-[1fr_1.1fr]">
      <aside className="relative isolate hidden flex-col justify-between overflow-hidden bg-navy p-12 text-navy-ink lg:flex xl:p-16">
        <Logo tone="navy" />
        <div aria-hidden="true" className="absolute top-1/2 -right-6 -z-10 grid -translate-y-1/2 gap-4 opacity-90 max-xl:hidden">
          {SHEET.map((pick, row) => <div key={row} className="flex gap-4">{["A", "B", "C", "D"].map((k) => <Bubble key={k} className={k === pick ? "size-12 border-violet bg-violet text-navy" : "size-12 border-navy-line bg-transparent text-navy-line"}>{k}</Bubble>)}</div>)}
        </div>
        <div className="max-w-sm">
          <p className="text-4xl leading-[1.1] font-bold tracking-tight">Every bubble you fill tells you something.</p>
          <dl className="mt-10 grid gap-5 text-sm">
            <div><dt className="font-semibold">Exam marking</dt><dd className="mt-1 text-navy-muted">+{s.correctMark} right, −{s.incorrectPenalty} wrong, 0 blank</dd></div>
            <div><dt className="font-semibold">Free every month</dt><dd className="mt-1 text-navy-muted">{s.freeMonthlyMockLimit} Full Mock, {s.freeDailyCommuteLimit} Quick Commute Run a day</dd></div>
            <div><dt className="font-semibold">Nothing missed is lost</dt><dd className="mt-1 text-navy-muted">Mistakes return until you get them right {MASTERY_STREAK} times in a row</dd></div>
          </dl>
        </div>
        <p className="text-sm text-navy-muted">Independent practice for the BCS Preliminary.</p>
      </aside>
      <main className="flex flex-1 flex-col bg-card px-5 py-6 sm:px-10">
        <Logo className="self-start lg:invisible" />
        <div className="mx-auto w-full max-w-sm flex-1 animate-rise content-center py-10">{children}</div>
      </main>
    </div>
  );
}
