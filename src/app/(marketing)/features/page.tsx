import type { Metadata } from "next";
import { Check, CloudAlert, Flag, Timer } from "lucide-react";
import { Bubble } from "@/components/brand";
import { LinkButton, Meter, Tag } from "@/components/common";
import { MASTERY_STREAK } from "@/lib/mastery";
import { getSettings } from "@/server/settings";

export const metadata: Metadata = { title: "Features" };
export const dynamic = "force-dynamic";

function ExamFigure({ right, wrong }: { right: number; wrong: number }) {
  return (
    <div className="grid gap-5">
      <div className="flex items-center justify-between"><span className="flex items-center gap-2 rounded-lg bg-muted px-3 py-2 text-lg font-bold tabular-nums"><Timer className="size-4.5" />47:12</span><span className="flex items-center gap-1.5 text-sm text-wrong-ink"><CloudAlert className="size-4" />Not saved, retrying</span></div>
      <div className="grid grid-cols-8 gap-2">{Array.from({ length: 16 }, (_, i) => <span key={i} className="relative w-fit"><Bubble state={i < 7 && i !== 4 ? "filled" : "empty"} className="size-8 text-xs">{i + 1}</Bubble>{(i === 4 || i === 6) && <span className="absolute -top-1 -right-1 grid size-4 place-items-center rounded-full bg-review text-navy"><Flag className="size-2.5" /></span>}</span>)}</div>
      <p className="flex gap-2"><Tag tone="good">Right +{right}</Tag><Tag tone="bad">Wrong −{wrong}</Tag><Tag>Blank 0</Tag></p>
    </div>
  );
}
function ResultFigure({ pass }: { pass: number }) {
  return (
    <div className="grid gap-4">
      {([["English", 78, "good"], ["Bangladesh Affairs", 61, "good"], ["Mathematics", 44, "warn"], ["Geography", 22, "bad"]] as const).map(([n, v, tone]) => <div key={n}><p className="mb-1.5 flex justify-between text-sm"><span className="font-medium">{n}</span><span className="font-semibold tabular-nums">{v}%</span></p><Meter value={v} tone={tone} mark={pass} /></div>)}
      <p className="mt-2 flex items-center gap-2 border-t pt-4 text-sm">{Array.from({ length: MASTERY_STREAK }, (_, i) => <Bubble key={i} state={i < MASTERY_STREAK - 1 ? "correct" : "empty"} className="size-7 text-xs">{i < MASTERY_STREAK - 1 ? "✓" : ""}</Bubble>)}<span className="ml-1 text-muted-foreground">{MASTERY_STREAK - 1} of {MASTERY_STREAK} in a row</span></p>
    </div>
  );
}
function PlanFigure() {
  return <ol className="grid gap-0">{[["Day 1", "Geography: rivers and climate"], ["Day 2", "Mathematics: percentages"], ["Day 3", "Vault retries, oldest first"], ["Day 4", "Quick Commute Run"]].map(([d, t], i) => <li key={d} className="relative flex gap-4 pb-5 last:pb-0"><Bubble state={i === 0 ? "filled" : "empty"} className="relative z-10 size-7 text-xs">{i + 1}</Bubble>{i < 3 && <span className="absolute top-7 bottom-0 left-3.5 w-px bg-input" />}<span><span className="block text-xs text-muted-foreground">{d}</span><span className="font-medium">{t}</span></span></li>)}</ol>;
}

export default async function FeaturesPage() {
  const s = await getSettings();
  const groups = [
    { id: "exam", title: "In the exam", figure: <ExamFigure right={s.correctMark} wrong={s.incorrectPenalty} />, items: [
      ["A clock you can trust", "The server keeps the deadline. Refreshing, closing the tab or changing your phone's clock never adds time."],
      ["Answers saved as you tap", "Each choice is stored straight away. If the connection drops, it keeps trying and tells you."],
      ["Mark for review", "Flag a doubtful question and jump back to it from the question sheet."],
      ["Real negative marking", `Each right answer earns ${s.correctMark}. Each wrong one costs ${s.incorrectPenalty}. Blanks cost nothing.`],
    ] },
    { id: "after", title: "After the exam", figure: <ResultFigure pass={s.passPercentage} />, items: [
      ["Marks by subject and topic", "See where the marks went, and how each exam compares with your earlier ones."],
      ["Full answer review", "Every question, your answer, the right answer and the explanation."],
      ["Mistake Vault", `Missed questions wait here until you get each one right ${MASTERY_STREAK} times in a row.`],
    ] },
    { id: "pro", title: "With Pro", figure: <PlanFigure />, items: [
      ["Weakness analysis", "A report on your weakest topics, with the numbers behind each point."],
      ["Personal study strategy", "A seven-day plan that begins with what costs you the most marks."],
      ["Explain simply", "Ask for an easy explanation of any missed question, in Bangla or English."],
    ] },
  ];
  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-24">
      <h1 className="max-w-[21ch] text-4xl leading-[1.08] font-extrabold tracking-[-0.03em] sm:text-6xl">Everything between “start” and “I know this now”</h1>
      <nav aria-label="On this page" className="mt-8 flex flex-wrap gap-2">{groups.map((g) => <LinkButton key={g.id} href={`#${g.id}`} variant="outline">{g.title}</LinkButton>)}</nav>
      <div className="mt-16 lg:mt-24">
        {groups.map((g) => (
          <section key={g.id} id={g.id} className="grid gap-10 border-t py-14 lg:grid-cols-[1fr_1.1fr] lg:gap-20 lg:py-20">
            <div className="self-start lg:sticky lg:top-28">
              <h2 className="text-3xl font-bold sm:text-4xl">{g.title}</h2>
              <figure className="mt-8"><div aria-hidden="true" className="rounded-2xl border bg-card p-5 shadow-raised sm:p-7">{g.figure}</div><figcaption className="mt-3 text-sm text-muted-foreground">Illustration with sample values.</figcaption></figure>
            </div>
            <dl className="divide-y self-center">
              {g.items.map(([t, d]) => <div key={t} className="flex gap-4 py-6 first:pt-0"><Check className="mt-1 size-5 shrink-0 text-primary" aria-hidden="true" /><div><dt className="text-lg font-semibold">{t}</dt><dd className="mt-1.5 max-w-[56ch] leading-relaxed text-muted-foreground">{d}</dd></div></div>)}
            </dl>
          </section>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-6 rounded-2xl bg-navy p-8 text-navy-ink sm:p-12">
        <h2 className="text-2xl font-bold sm:text-3xl">See it with your own marks.</h2>
        <div className="flex flex-wrap gap-3"><LinkButton href="/register" size="lg">Start Preparing</LinkButton><LinkButton href="/pricing" size="lg" variant="ghost" className="border-navy-line hover:bg-navy-raised hover:text-navy-ink dark:hover:bg-navy-raised">Compare plans</LinkButton></div>
      </div>
    </div>
  );
}
