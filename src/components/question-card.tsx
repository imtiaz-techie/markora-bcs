"use client";

import { Check, X } from "lucide-react";
import { useId, useState } from "react";
import { Bubble, type BubbleState } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/spinner";
import { OPTION_KEYS, type OptionKey, type PublicQuestion } from "@/lib/types";
import { cn } from "@/lib/utils";

/** The four options as real radio inputs, so keyboards and screen readers work without extra code. */
export function OptionList({ name, options, value, onChange, disabled, correct }: {
  name: string; options: Record<OptionKey, string>; value: OptionKey | null; onChange?: (o: OptionKey) => void; disabled?: boolean;
  /** Set once the answer is known, to mark the right and wrong options. */
  correct?: OptionKey;
}) {
  return (
    <div role="radiogroup" aria-label="Options" className="grid gap-2">
      {OPTION_KEYS.map((k) => {
        const picked = value === k;
        const state: BubbleState = correct ? (k === correct ? "correct" : picked ? "wrong" : "empty") : picked ? "filled" : "empty";
        return (
          <label
            key={k}
            className={cn(
              "flex min-h-13 items-center gap-3 rounded-xl border bg-card px-3 py-2 transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
              !disabled && "hover:border-primary/50 active:bg-secondary/60",
              state === "filled" && "border-primary bg-secondary/60",
              state === "correct" && "border-correct bg-correct-soft",
              state === "wrong" && "border-wrong bg-wrong-soft",
            )}
          >
            <input type="radio" name={name} value={k} checked={picked} disabled={disabled} onChange={() => onChange?.(k)} className="sr-only" />
            <Bubble state={state}>{k}</Bubble>
            <span className="min-w-0 flex-1 text-base break-words">{options[k]}</span>
            {state === "correct" && <span className="flex items-center gap-1 text-sm font-medium text-correct-ink"><Check className="size-4" aria-hidden="true" />{picked ? "Your answer" : "Correct"}</span>}
            {state === "wrong" && <span className="flex items-center gap-1 text-sm font-medium text-wrong-ink"><X className="size-4" aria-hidden="true" />Your answer</span>}
          </label>
        );
      })}
    </div>
  );
}

export type Verdict = { isCorrect: boolean; correctOption: OptionKey; explanation: string };

/** One question that is checked by the server as soon as the user confirms. */
export function QuestionCard<V extends Verdict>({ question, meta, onCheck, footer, disabled, allowAgain }: {
  question: PublicQuestion; meta?: React.ReactNode; onCheck: (o: OptionKey) => Promise<V | undefined>; footer?: (v: V | null) => React.ReactNode; disabled?: boolean; allowAgain?: boolean;
}) {
  const name = useId();
  const [picked, setPicked] = useState<OptionKey | null>(null);
  const [verdict, setVerdict] = useState<V | null>(null);
  const [pending, setPending] = useState(false);
  const check = async () => {
    if (!picked) return;
    setPending(true);
    const v = await onCheck(picked);
    setPending(false);
    if (v) setVerdict(v);
  };
  return (
    <article className="rounded-xl border bg-card p-4 sm:p-6">
      <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
        <span>{question.subject} / {question.topic}</span>
        {meta}
      </div>
      <h2 className="mb-4 font-sans text-lg leading-relaxed font-semibold">{question.text}</h2>
      <OptionList name={name} options={question.options} value={picked} onChange={setPicked} disabled={pending || verdict !== null || disabled} correct={verdict?.correctOption} />
      <div aria-live="polite">
        {verdict && (
          <div className="mt-4 rounded-lg bg-muted p-4">
            <p className={cn("font-semibold", verdict.isCorrect ? "text-correct-ink" : "text-wrong-ink")}>{verdict.isCorrect ? "Correct" : `Not quite. The answer is ${verdict.correctOption}.`}</p>
            {verdict.explanation && <p className="mt-1 leading-relaxed">{verdict.explanation}</p>}
          </div>
        )}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        {!verdict && <Button onClick={check} disabled={!picked || pending || disabled}>{pending && <Spinner />}Check answer</Button>}
        {verdict && allowAgain && <Button variant="outline" onClick={() => { setVerdict(null); setPicked(null); }}>Try again</Button>}
        {footer?.(verdict)}
      </div>
    </article>
  );
}
