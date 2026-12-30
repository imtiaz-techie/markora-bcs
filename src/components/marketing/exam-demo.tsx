"use client";

import { RotateCcw } from "lucide-react";
import { useState } from "react";
import { Bubble, type BubbleState } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { OPTION_KEYS, type OptionKey } from "@/lib/types";
import { cn } from "@/lib/utils";

// Three fixed demo questions. The real bank never sends answers to the browser before submission.
const DEMO: { subject: string; q: string; lang: string; options: Record<OptionKey, string>; answer: OptionKey }[] = [
  { subject: "Bangladesh Affairs", lang: "bn", q: "মুক্তিযুদ্ধের সময় বাংলাদেশকে কয়টি সেক্টরে ভাগ করা হয়েছিল?", options: { A: "৯টি", B: "১০টি", C: "১১টি", D: "১২টি" }, answer: "C" },
  { subject: "English", lang: "en", q: "The synonym of ‘candid’ is —", options: { A: "frank", B: "secretive", C: "cruel", D: "lazy" }, answer: "A" },
  { subject: "Mathematics", lang: "en", q: "If x + y = 7 and xy = 12, then x² + y² = ?", options: { A: "37", B: "25", C: "49", D: "61" }, answer: "B" },
];

/** A working three-question exam: answer, move around and watch negative marking happen. */
export function ExamDemo() {
  const [picks, setPicks] = useState<(OptionKey | null)[]>(DEMO.map(() => null));
  const [at, setAt] = useState(0);
  const right = picks.filter((p, i) => p === DEMO[i].answer).length;
  const wrong = picks.filter((p, i) => p && p !== DEMO[i].answer).length;
  const score = right - wrong * 0.5;
  const d = DEMO[at];
  const pick = picks[at];
  return (
    <div className="overflow-hidden rounded-2xl bg-card text-card-foreground shadow-float">
      <div className="flex items-center justify-between gap-4 border-b px-5 py-4 sm:px-7">
        <div role="group" aria-label="Demo questions" className="flex gap-2">
          {DEMO.map((x, i) => (
            <button key={x.subject} type="button" onClick={() => setAt(i)} aria-current={i === at ? "true" : undefined} aria-label={`Demo question ${i + 1}`} className="rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
              <Bubble state={!picks[i] ? "empty" : picks[i] === x.answer ? "correct" : "wrong"} className={cn("size-10", i === at && "ring-2 ring-foreground ring-offset-2 ring-offset-card")}>{i + 1}</Bubble>
            </button>
          ))}
        </div>
        <p className="flex items-baseline gap-2" aria-live="polite"><span className="text-sm text-muted-foreground">Score</span><span className="text-3xl leading-none font-bold tabular-nums">{score < 0 ? `−${Math.abs(score)}` : score}</span></p>
      </div>
      <div className="px-5 py-6 sm:px-7">
        <p className="text-sm font-medium text-secondary-foreground">{d.subject}</p>
        <p id="demo-question" lang={d.lang} className="mt-2 min-h-16 text-lg leading-relaxed font-semibold sm:text-xl">{d.q}</p>
        <div role="group" aria-labelledby="demo-question" className="mt-4 grid gap-2.5 sm:grid-cols-2">
          {OPTION_KEYS.map((k) => {
            const state: BubbleState = !pick ? "empty" : k === d.answer ? "correct" : k === pick ? "wrong" : "empty";
            return (
              <button key={k} type="button" disabled={pick !== null} onClick={() => setPicks((p) => p.map((v, j) => (j === at ? k : v)))}
                className={cn("flex min-h-14 items-center gap-3 rounded-xl border bg-card px-3.5 text-left transition-colors outline-none enabled:hover:border-primary/60 enabled:hover:bg-secondary/50 focus-visible:ring-3 focus-visible:ring-ring/50", state === "correct" && "border-correct bg-correct-soft", state === "wrong" && "border-wrong bg-wrong-soft")}>
                <Bubble state={state}>{k}</Bubble>
                <span lang={d.lang}>{d.options[k]}{state === "correct" && <span className="sr-only"> (correct)</span>}{state === "wrong" && <span className="sr-only"> (your answer, wrong)</span>}</span>
              </button>
            );
          })}
        </div>
        <div className="mt-5 flex min-h-10 items-center justify-between gap-3">
          <p className={cn("text-sm", !pick ? "text-muted-foreground" : pick === d.answer ? "font-semibold text-correct-ink" : "font-semibold text-wrong-ink")}>{!pick ? "Pick one. A wrong answer costs half a mark." : pick === d.answer ? "Correct, +1" : `Wrong, −0.5. The answer is ${d.answer}.`}</p>
          {picks.every(Boolean) ? <Button variant="outline" size="sm" onClick={() => { setPicks(DEMO.map(() => null)); setAt(0); }}><RotateCcw aria-hidden="true" />Start again</Button>
            : <Button size="sm" onClick={() => setAt((at + 1) % DEMO.length)}>Next</Button>}
        </div>
      </div>
    </div>
  );
}
