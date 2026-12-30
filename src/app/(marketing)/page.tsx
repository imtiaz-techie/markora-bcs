import { ArrowRight, BookOpenCheck, ChartColumn, CloudCheck, Flag, RotateCw, Sparkles, Timer } from "lucide-react";
import { Bubble, LogoMark } from "@/components/brand";
import { LinkButton, Meter, Tag } from "@/components/common";
import { ExamDemo } from "@/components/marketing/exam-demo";
import { Faq } from "@/components/marketing/faq";
import { PlanCards } from "@/components/marketing/plan-cards";
import { ProductPreview } from "@/components/marketing/product-preview";
import { MASTERY_STREAK } from "@/lib/mastery";
import { db } from "@/server/db";
import { getSettings } from "@/server/settings";

export const dynamic = "force-dynamic";
const wrap = "mx-auto max-w-7xl px-4 sm:px-6 lg:px-8";
const h2 = "text-3xl leading-[1.15] font-bold sm:text-4xl";

export default async function HomePage() {
  const [s, questions, subjects] = await Promise.all([getSettings(), db.question.count({ where: { isActive: true } }), db.subject.count({ where: { topics: { some: { questions: { some: { isActive: true } } } } } })]);
  const stats = [
    [questions, "questions in the bank"], [subjects, "BCS subjects covered"], [`−${s.incorrectPenalty}`, "for a wrong answer, as in the real exam"], [MASTERY_STREAK, "right in a row to master a mistake"],
  ];
  return (
    <>
      {/* Hero: the headline on light, the product crossing into navy. */}
      <section className="relative isolate overflow-hidden">
        <div aria-hidden="true" className="bubble-field absolute inset-0 -z-10 text-input/70 [mask-image:radial-gradient(60rem_34rem_at_85%_0%,black,transparent)]" />
        <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-[17rem] bg-navy sm:h-[21rem] lg:h-[24rem]" />
        <div className={`${wrap} pt-14 sm:pt-20 lg:pt-24`}>
          <div className="grid items-end gap-x-16 gap-y-6 lg:grid-cols-[1.35fr_1fr]">
            <h1 className="animate-rise text-[2.625rem] leading-[1.05] font-extrabold tracking-[-0.035em] sm:text-6xl lg:text-7xl">Your BCS Journey, Powered by Intelligence.</h1>
            <div className="animate-rise [animation-delay:80ms]">
              <p className="max-w-[46ch] text-lg leading-relaxed text-muted-foreground">Practice smarter, understand your weaknesses, and prepare for BCS Preliminary with intelligent examination tools.</p>
              <div className="mt-7 flex flex-wrap gap-3">
                <LinkButton href="/register" size="lg">Start Preparing<ArrowRight aria-hidden="true" /></LinkButton>
                <LinkButton href="/features" size="lg" variant="outline">Explore Features</LinkButton>
              </div>
            </div>
          </div>
          <div className="mt-12 animate-rise pb-14 [animation-delay:160ms] sm:mt-16 sm:pb-20"><ProductPreview /></div>
        </div>
      </section>

      <section aria-label="Platform numbers" className="bg-navy text-navy-ink">
        <dl className={`${wrap} grid grid-cols-2 gap-x-6 gap-y-8 border-t border-navy-line py-12 lg:grid-cols-4 lg:py-14`}>
          {stats.map(([n, label]) => <div key={String(label)} className="flex flex-col-reverse justify-end gap-2"><dt className="max-w-[24ch] text-sm text-navy-muted">{label}</dt><dd className="text-4xl font-bold tracking-tight tabular-nums sm:text-5xl">{n}</dd></div>)}
        </dl>
      </section>

      {/* Core features: each cell shows a piece of the product instead of describing it with an icon. */}
      <section className={`${wrap} py-20 lg:py-28`}>
        <h2 className={`${h2} max-w-[22ch]`}>One place to sit the exam, see the damage and fix it</h2>
        <div className="mt-10 grid gap-4 lg:grid-cols-6">
          <article className="flex flex-col justify-between gap-8 rounded-2xl border bg-card p-6 shadow-card sm:p-8 lg:col-span-4 lg:flex-row lg:items-end">
            <div className="max-w-[40ch]"><Timer className="size-6 text-primary" aria-hidden="true" /><h3 className="mt-4 text-xl font-semibold">A Full Mock that behaves like the hall</h3><p className="mt-2 leading-relaxed text-muted-foreground">Up to {s.fullMockQuestionCount} questions in {s.fullMockDurationMinutes} minutes. The server holds the clock, so a refresh never buys time.</p></div>
            <div aria-hidden="true" className="grid shrink-0 grid-cols-8 gap-1.5 lg:grid-cols-6">{Array.from({ length: 24 }, (_, i) => <Bubble key={i} state={[0, 1, 2, 4, 5, 7, 8, 9, 11].includes(i) ? "filled" : "empty"} className="size-7 text-[0.625rem]">{i + 1}</Bubble>)}</div>
          </article>
          <article className="rounded-2xl border bg-card p-6 shadow-card sm:p-8 lg:col-span-2">
            <CloudCheck className="size-6 text-teal-ink" aria-hidden="true" /><h3 className="mt-4 text-xl font-semibold">Quick Commute Run</h3>
            <p className="mt-2 leading-relaxed text-muted-foreground">Up to {s.quickQuestionCount} questions in {s.quickDurationMinutes} minutes, built for one thumb. Lose signal in a tunnel and your answers catch up when it returns.</p>
          </article>
          <article className="rounded-2xl border bg-card p-6 shadow-card sm:p-8 lg:col-span-3">
            <RotateCw className="size-6 text-primary" aria-hidden="true" /><h3 className="mt-4 text-xl font-semibold">Mistake Vault</h3>
            <p className="mt-2 max-w-[48ch] leading-relaxed text-muted-foreground">Every wrong or blank answer is kept. Get it right {MASTERY_STREAK} times in a row and it counts as mastered. One slip and the count starts again.</p>
            <div aria-hidden="true" className="mt-6 flex items-center gap-2">{Array.from({ length: MASTERY_STREAK }, (_, i) => <span key={i} className="flex items-center gap-2"><Bubble state="correct">✓</Bubble>{i < MASTERY_STREAK - 1 && <span className="h-0.5 w-8 bg-correct/50" />}</span>)}<Tag tone="good" className="ml-2">Mastered</Tag></div>
          </article>
          <article className="rounded-2xl border bg-card p-6 shadow-card sm:p-8 lg:col-span-3">
            <ChartColumn className="size-6 text-primary" aria-hidden="true" /><h3 className="mt-4 text-xl font-semibold">Marks by subject and topic</h3>
            <p className="mt-2 max-w-[48ch] leading-relaxed text-muted-foreground">See what you lose to weak subjects, and what you lose to negative marking.</p>
            <div aria-hidden="true" className="mt-6 grid gap-3">{([[82, "good"], [54, "good"], [38, "warn"], [18, "bad"]] as const).map(([v, tone]) => <Meter key={v} value={v} tone={tone} mark={50} />)}</div>
          </article>
        </div>
      </section>

      <section className="border-y bg-card">
        <div className={`${wrap} grid gap-12 py-20 lg:grid-cols-[1fr_2fr] lg:py-28`}>
          <h2 className={h2}>How Markora works</h2>
          <ol className="grid gap-10 sm:grid-cols-3 sm:gap-8">
            {([
              [BookOpenCheck, "Sit an exam", "Pick a Full Mock or a Quick Commute Run. Answers save as you tap."],
              [ChartColumn, "Read the result", "Score, pass line, every answer explained, weakest subject first."],
              [RotateCw, "Repair the gaps", "Retry what you missed until it sticks, then sit the next one."],
            ] as const).map(([Icon, t, d], i) => (
              <li key={t} className="border-t-2 border-foreground pt-5"><p className="flex items-center justify-between text-sm font-semibold tabular-nums">Step {i + 1}<Icon className="size-5 text-primary" aria-hidden="true" /></p><h3 className="mt-6 text-xl font-semibold">{t}</h3><p className="mt-2 leading-relaxed text-muted-foreground">{d}</p></li>
            ))}
          </ol>
        </div>
      </section>

      <section className="relative isolate overflow-hidden bg-navy text-navy-ink">
        <div aria-hidden="true" className="bubble-field absolute inset-0 -z-10 text-navy-line/80 [mask-image:radial-gradient(50rem_30rem_at_0%_100%,black,transparent)]" />
        <div className={`${wrap} grid items-center gap-12 py-20 lg:grid-cols-[1fr_1.15fr] lg:gap-20 lg:py-28`}>
          <div>
            <h2 className={h2}>Try the exam right here</h2>
            <p className="mt-4 max-w-[46ch] text-lg leading-relaxed text-navy-muted">Three questions, real marking. The full version adds what you need under pressure.</p>
            <ul className="mt-8 grid gap-4 text-navy-ink">
              {([[Flag, "Mark a doubtful question and jump back to it"], [Timer, "A clock that keeps going if you close the page"], [CloudCheck, "Every answer saved the moment you choose it"]] as const).map(([Icon, t]) => <li key={t} className="flex items-center gap-3"><span className="grid size-9 shrink-0 place-items-center rounded-lg bg-navy-raised text-violet"><Icon className="size-4.5" aria-hidden="true" /></span>{t}</li>)}
            </ul>
          </div>
          <ExamDemo />
        </div>
      </section>

      <section className={`${wrap} grid items-center gap-12 py-20 lg:grid-cols-[1.15fr_1fr] lg:gap-20 lg:py-28`}>
        <figure className="order-last lg:order-first">
          <div className="grid gap-4 rounded-2xl border bg-card p-5 shadow-raised sm:p-7">
            <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-secondary px-4 py-3 text-secondary-foreground">Why is x² + y² equal to 25 here?</p>
            <div className="flex gap-3">
              <LogoMark className="size-8" />
              <div className="min-w-0 rounded-2xl rounded-tl-md bg-muted px-4 py-3 leading-relaxed"><p>Square the sum, then take away what you counted twice.</p><p className="mt-2 font-medium tabular-nums">7² − 2 × 12 = 49 − 24 = 25</p><p lang="bn" className="mt-2 text-muted-foreground">যোগফলের বর্গ থেকে গুণফলের দ্বিগুণ বাদ দিলেই উত্তর।</p></div>
            </div>
          </div>
          <figcaption className="mt-3 text-sm text-muted-foreground">Sample explanation, written for this page.</figcaption>
        </figure>
        <div>
          <Sparkles className="size-7 text-primary" aria-hidden="true" />
          <h2 className={`${h2} mt-4`}>Help that has read your results</h2>
          <p className="mt-4 max-w-[48ch] text-lg leading-relaxed text-muted-foreground">Pro studies your own marks. It names the topics that cost you most, plans the next seven days and explains any missed question simply, in Bangla or English.</p>
          <p className="mt-4 max-w-[48ch] text-muted-foreground">When no AI model is available you still get a rule-based report, and it is labelled as one.</p>
          <LinkButton href="/features" variant="outline" className="mt-7">Explore Features</LinkButton>
        </div>
      </section>

      <section className="border-t bg-card">
        <div className={`${wrap} py-20 lg:py-28`}>
          <h2 className={`${h2} max-w-[20ch]`}>Start free. Upgrade when one mock a month is not enough.</h2>
          <div className="mt-12 max-w-5xl"><PlanCards s={s} freeAction={<LinkButton href="/register" size="lg" variant="outline" className="w-full">Create a free account</LinkButton>} proAction={<LinkButton href="/pricing" size="lg" className="w-full">See Pro in detail</LinkButton>} /></div>
        </div>
      </section>

      <section className={`${wrap} py-20 lg:py-28`}>
        <div className="flex flex-wrap items-center gap-3"><h2 className={h2}>What students will say here</h2><Tag tone="warn">Sample content</Tag></div>
        <p className="mt-3 max-w-[60ch] text-muted-foreground">These are placeholders, not real reviews. They will be replaced once learners have shared their own words.</p>
        <div className="mt-10 grid gap-x-12 gap-y-10 md:grid-cols-[1.4fr_1fr]">
          <blockquote className="border-l-2 border-primary pl-6"><p className="text-xl leading-relaxed font-medium sm:text-2xl sm:leading-relaxed">“I stopped guessing once I saw how many marks my guesses were costing me.”</p><footer className="mt-4 text-sm text-muted-foreground">Sample quote, 50th BCS candidate</footer></blockquote>
          <blockquote className="border-l-2 border-teal pl-6"><p className="text-lg leading-relaxed">“Two runs on the bus each day, then the vault at night.”</p><footer className="mt-4 text-sm text-muted-foreground">Sample quote, working candidate</footer></blockquote>
        </div>
      </section>

      <section id="faq" className="border-t bg-card">
        <div className={`${wrap} grid gap-10 py-20 lg:grid-cols-[1fr_2fr] lg:py-28`}>
          <h2 className={h2}>Questions people ask</h2>
          <Faq items={[
            ["Is the pass line official?", `No. The ${s.passPercentage}% pass line is a practice target set by this platform. The real cut-off changes with every BCS.`],
            ["What happens if my internet drops during an exam?", "Your answers stay on the page and are sent again as soon as you are back online. The clock keeps running on the server, so the time left is always correct."],
            ["How many questions does a Full Mock have?", `It is set for ${s.fullMockQuestionCount}. The bank holds ${questions} questions today, so a mock uses up to that many, each one once.`],
            ["Does Pro charge me again automatically?", `No. Pro lasts ${s.proDurationDays} days and then your account returns to Free. Your results and vault stay saved. The checkout on this site is a demonstration and takes no money.`],
            ["Can I use it in Bangla?", "Questions appear in the language they are asked in. AI reports and explanations are available in Bangla and English."],
          ]} />
        </div>
      </section>

      <section className="bg-primary text-white dark:bg-[#5246d3]">
        <div className={`${wrap} flex flex-col items-start justify-between gap-8 py-16 md:flex-row md:items-center`}>
          <h2 className="max-w-[18ch] text-3xl leading-[1.1] font-bold sm:text-5xl">Your first Full Mock is free.</h2>
          <LinkButton href="/register" size="lg" className="bg-white text-[#41379f] hover:bg-white/90 dark:hover:bg-white/90">Start Preparing<ArrowRight aria-hidden="true" /></LinkButton>
        </div>
      </section>
    </>
  );
}
