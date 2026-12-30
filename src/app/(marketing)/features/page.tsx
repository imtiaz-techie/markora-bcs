import type { Metadata } from "next";
import { LinkButton } from "@/components/common";
import { MASTERY_STREAK } from "@/lib/mastery";
import { getSettings } from "@/server/settings";

export const metadata: Metadata = { title: "Features" };
export const dynamic = "force-dynamic";

export default async function FeaturesPage() {
  const s = await getSettings();
  const groups = [
    { title: "In the exam", items: [
      ["A clock you can trust", "The server keeps the deadline. Refreshing, closing the tab or changing your phone's clock never adds time."],
      ["Answers saved as you tap", "Each choice is stored straight away. If the connection drops, it keeps trying and tells you."],
      ["Mark for review", "Flag a doubtful question and jump back to it from the question sheet."],
      ["Real negative marking", `Each right answer earns ${s.correctMark}. Each wrong one costs ${s.incorrectPenalty}. Blanks cost nothing.`],
    ] },
    { title: "After the exam", items: [
      ["Marks by subject and topic", "See where the marks went, and how each exam compares with your earlier ones."],
      ["Full answer review", "Every question, your answer, the right answer and the explanation."],
      ["Mistake Vault", `Missed questions wait here until you get each one right ${MASTERY_STREAK} times in a row.`],
    ] },
    { title: "With Pro", items: [
      ["Weakness analysis", "A report on your weakest topics, with the numbers behind each point."],
      ["Personal study strategy", "A seven-day plan that begins with what costs you the most marks."],
      ["Explain simply", "Ask for an easy explanation of any missed question, in Bangla or English."],
    ] },
  ];
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:py-16">
      <h1 className="max-w-[20ch] text-4xl font-bold tracking-tight sm:text-5xl">Everything between “start” and “I know this now”</h1>
      <div className="mt-12 space-y-12">
        {groups.map((g) => (
          <section key={g.title} className="grid gap-6 border-t pt-8 md:grid-cols-[1fr_2.5fr]">
            <h2 className="text-2xl font-bold">{g.title}</h2>
            <dl className="grid gap-x-10 gap-y-7 sm:grid-cols-2">
              {g.items.map(([t, d]) => <div key={t}><dt className="font-heading text-lg font-semibold">{t}</dt><dd className="mt-1 text-muted-foreground">{d}</dd></div>)}
            </dl>
          </section>
        ))}
      </div>
      <div className="mt-14 flex flex-wrap gap-3"><LinkButton href="/register" size="lg">Sign up free</LinkButton><LinkButton href="/pricing" size="lg" variant="outline">Compare plans</LinkButton></div>
    </div>
  );
}
