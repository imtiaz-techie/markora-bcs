import { HeroSheet } from "@/components/hero-sheet";
import { LinkButton } from "@/components/common";
import { MASTERY_STREAK } from "@/lib/mastery";
import { getSettings } from "@/server/settings";
import { ArrowRight } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const s = await getSettings();
  const modes = [
    { name: "Full Mock Exam", q: s.fullMockQuestionCount, min: s.fullMockDurationMinutes, body: "The whole syllabus in one sitting. Take it at a desk, with your phone on silent." },
    { name: "Quick Commute Run", q: s.quickQuestionCount, min: s.quickDurationMinutes, body: "Built for one thumb. Lose signal or refresh the page, and your answers and the clock stay right." },
  ];
  return (
    <>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:py-20">
        <div>
          <h1 lang="bn" className="text-5xl leading-[1.12] font-extrabold tracking-tight sm:text-6xl">প্রিলির আগেই প্রিলি দিন।</h1>
          <p className="mt-5 max-w-[46ch] text-lg leading-relaxed text-muted-foreground">Sit timed BCS Preliminary mocks with real negative marking. See what cost you marks, then retry those questions until they stick.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <LinkButton href="/register" size="lg">Sign up free<ArrowRight aria-hidden="true" /></LinkButton>
            <LinkButton href="/features" size="lg" variant="outline">See how it works</LinkButton>
          </div>
        </div>
        <HeroSheet />
      </section>

      <section className="border-y bg-card">
        <div className="mx-auto grid max-w-6xl md:grid-cols-2 md:divide-x">
          {modes.map((m) => (
            <div key={m.name} className="border-b px-4 py-10 last:border-b-0 sm:px-6 md:border-b-0 md:py-14 md:first:pr-12 md:last:pl-12">
              <h2 className="text-2xl font-bold">{m.name}</h2>
              <p className="mt-2 font-heading text-lg font-medium text-primary">Up to {m.q} questions, {m.min} minutes</p>
              <p className="mt-3 max-w-[48ch] text-muted-foreground">{m.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-[1fr_1.4fr] md:py-20">
        <h2 className="text-3xl leading-tight font-bold sm:text-4xl">A wrong answer is the start, not the end</h2>
        <ol className="space-y-8">
          {[
            ["Miss a question", "Every wrong or blank answer goes into your Mistake Vault when you submit."],
            ["Retry it later", `Get it right ${MASTERY_STREAK} times in a row and it counts as mastered. One slip and the count starts again.`],
            ["Work on the pattern", "Pro reads your results by subject and topic, then writes a weakness report and a weekly plan in Bangla or English."],
          ].map(([t, d], i) => (
            <li key={t} className="flex gap-4">
              <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-primary font-heading font-bold text-primary-foreground">{i + 1}</span>
              <div><h3 className="text-xl font-semibold">{t}</h3><p className="mt-1 max-w-[56ch] text-muted-foreground">{d}</p></div>
            </li>
          ))}
        </ol>
      </section>

      <section className="bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-12 sm:px-6 md:flex-row md:items-center">
          <h2 className="text-3xl font-bold">Your first full mock is free.</h2>
          <LinkButton href="/register" size="lg" variant="secondary">Sign up free</LinkButton>
        </div>
      </section>
    </>
  );
}
