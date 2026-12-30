"use client";

import { useState } from "react";
import { Bubble, type BubbleState } from "@/components/brand";
import { OPTION_KEYS, type OptionKey } from "@/lib/types";
import { cn } from "@/lib/utils";

// Three fixed demo questions. The real bank never sends answers to the browser before submission.
const DEMO: { q: string; options: Record<OptionKey, string>; answer: OptionKey }[] = [
  { q: "মুক্তিযুদ্ধের সময় বাংলাদেশকে কয়টি সেক্টরে ভাগ করা হয়েছিল?", options: { A: "৯টি", B: "১০টি", C: "১১টি", D: "১২টি" }, answer: "C" },
  { q: "The synonym of ‘candid’ is —", options: { A: "frank", B: "secretive", C: "cruel", D: "lazy" }, answer: "A" },
  { q: "If x + y = 7 and xy = 12, then x² + y² = ?", options: { A: "37", B: "25", C: "49", D: "61" }, answer: "B" },
];

/** A working scrap of an OMR sheet: fill a bubble and watch negative marking happen. */
export function HeroSheet() {
  const [picks, setPicks] = useState<(OptionKey | null)[]>(DEMO.map(() => null));
  const right = picks.filter((p, i) => p === DEMO[i].answer).length;
  const wrong = picks.filter((p, i) => p && p !== DEMO[i].answer).length;
  const score = right - wrong * 0.5;
  return (
    <div className="rounded-2xl border border-sheet-line bg-sheet p-4 sm:p-6">
      <div className="flex items-center justify-between gap-4 border-b border-sheet-line pb-4">
        <p className="font-medium text-sheet-ink">Try three. Wrong answers cost half a mark.</p>
        <p className="text-right" aria-live="polite"><span className="block text-sm text-sheet-ink">Score</span><span className="font-heading text-3xl leading-none font-bold tabular-nums">{score < 0 ? `−${Math.abs(score)}` : score}</span></p>
      </div>
      <ol className="divide-y divide-sheet-line">
        {DEMO.map((d, i) => {
          const pick = picks[i];
          return (
            <li key={d.q} className="py-4 last:pb-0">
              <div className="flex items-start justify-between gap-3">
                <p id={`demo-${i}`} className="font-medium">{i + 1}. {d.q}</p>
                {pick && <span className={cn("shrink-0 font-heading font-bold tabular-nums", pick === d.answer ? "text-correct-ink" : "text-wrong-ink")}>{pick === d.answer ? "+1" : "−0.5"}</span>}
              </div>
              <div role="group" aria-labelledby={`demo-${i}`} className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2">
                {OPTION_KEYS.map((k) => {
                  const state: BubbleState = !pick ? "empty" : k === d.answer ? "correct" : k === pick ? "wrong" : "empty";
                  return (
                    <button key={k} type="button" disabled={pick !== null} onClick={() => setPicks((p) => p.map((v, j) => (j === i ? k : v)))} className="group flex min-h-11 items-center gap-2.5 rounded-full pr-3 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                      <Bubble state={state} className={cn(!pick && "group-hover:border-primary group-hover:text-primary")}>{k}</Bubble>
                      <span>{d.options[k]}{state === "correct" && <span className="sr-only"> (correct)</span>}{state === "wrong" && <span className="sr-only"> (your answer, wrong)</span>}</span>
                    </button>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ol>
      {right + wrong > 0 && <button type="button" onClick={() => setPicks(DEMO.map(() => null))} className="mt-4 text-sm font-medium text-sheet-ink underline underline-offset-4">Erase and start again</button>}
    </div>
  );
}
