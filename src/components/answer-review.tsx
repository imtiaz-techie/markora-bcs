"use client";

import { useState } from "react";
import { Bubble } from "@/components/brand";
import { ExplainButton } from "@/components/explain-button";
import { OptionList } from "@/components/question-card";
import { Tag } from "@/components/common";
import { Button } from "@/components/ui/button";
import type { ResultDetail } from "@/server/results";

type Answer = ResultDetail["answers"][number];
const kind = (a: Answer) => (a.selectedOption === null ? "blank" : a.isCorrect ? "correct" : "wrong");
const FILTERS = [["all", "All"], ["wrong", "Wrong"], ["blank", "Blank"], ["correct", "Correct"]] as const;
const STEP = 10;

export function AnswerReview({ answers, canExplain }: { answers: Answer[]; canExplain?: boolean }) {
  const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>("all");
  const [shown, setShown] = useState(STEP);
  const list = answers.filter((a) => filter === "all" || kind(a) === filter);
  return (
    <>
      <div role="group" aria-label="Show answers" className="mb-4 flex flex-wrap gap-2">
        {FILTERS.map(([key, label]) => (
          <Button key={key} size="sm" variant={filter === key ? "default" : "outline"} aria-pressed={filter === key} onClick={() => { setFilter(key); setShown(STEP); }}>{label} ({key === "all" ? answers.length : answers.filter((a) => kind(a) === key).length})</Button>
        ))}
      </div>
      {!list.length && <p className="py-6 text-center text-muted-foreground">No questions in this group.</p>}
      <ol className="divide-y">
        {list.slice(0, shown).map((a) => {
          const k = kind(a);
          return (
            <li key={a.id} className="grid gap-x-6 gap-y-3 py-7 first:pt-2 sm:grid-cols-[2.5rem_1fr]">
              <Bubble state={k === "blank" ? "empty" : k} className="max-sm:hidden">{a.position}</Bubble>
              <div className="min-w-0">
              <div className="mb-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground"><Tag tone={k === "correct" ? "good" : k === "wrong" ? "bad" : "neutral"}>{k === "correct" ? "Correct" : k === "wrong" ? "Wrong" : "Blank"}</Tag>{a.subject} / {a.topic}</div>
              <h3 className="mb-4 text-base leading-relaxed font-semibold tracking-normal"><span className="sm:sr-only">{a.position}. </span>{a.text}</h3>
              <OptionList name={`review-${a.id}`} options={a.options} value={a.selectedOption} correct={a.correctOption} disabled />
              {a.explanation && <p className="mt-3 rounded-lg bg-muted p-4 text-[0.9375rem] leading-relaxed">{a.explanation}</p>}
              {canExplain && k !== "correct" && <div className="mt-3"><ExplainButton questionId={a.id} /></div>}
              </div>
            </li>
          );
        })}
      </ol>
      {list.length > shown && <Button variant="outline" className="mt-2 w-full" onClick={() => setShown(shown + STEP)}>Show {Math.min(STEP, list.length - shown)} more</Button>}
    </>
  );
}
