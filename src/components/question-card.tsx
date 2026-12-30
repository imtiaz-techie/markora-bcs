"use client";

import { Check, CircleCheck, CircleX, X } from "lucide-react";
import { useId, useState } from "react";
import { Bubble, type BubbleState } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/spinner";
import { OPTION_KEYS, type OptionKey, type PublicQuestion } from "@/lib/types";
import { cn } from "@/lib/utils";

/** The four options as real radio inputs, so keyboards and screen readers work without extra code. */
export function OptionList({ name, options, value, onChange, disabled, correct, large }: {
  name: string; options: Record<OptionKey, string>; value: OptionKey | null; onChange?: (o: OptionKey) => void; disabled?: boolean;
  /** Set once the answer is known, to mark the right and wrong options. */
  correct?: OptionKey;
  /** Roomier targets for the exam screen. */
  large?: boolean;
}) {
  return (
    <div role="radiogroup" aria-label="Options" className={cn("grid", large ? "gap-3" : "gap-2 sm:grid-cols-2")}>
      {OPTION_KEYS.map((k) => {
        const picked = value === k;
        const state: BubbleState = correct ? (k === correct ? "correct" : picked ? "wrong" : "empty") : picked ? "filled" : "empty";
        return (
          <label
            key={k}
            className={cn(
              "group flex items-center gap-3 rounded-xl border bg-card transition-[background-color,border-color,box-shadow] duration-150 has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
              large ? "min-h-16 gap-4 px-4 py-3 shadow-card" : "min-h-13 px-3 py-2",
              !disabled && "hover:border-primary/60 hover:bg-secondary/40 active:bg-secondary",
              state === "filled" && "border-primary bg-secondary/70 shadow-[inset_0_0_0_1px_var(--primary)]",
              state === "correct" && "border-correct bg-correct-soft",
              state === "wrong" && "border-wrong bg-wrong-soft",
            )}
          >
            <input type="radio" name={name} value={k} checked={picked} disabled={disabled} onChange={() => onChange?.(k)} className="sr-only" />
            <Bubble state={state} className={cn(large && "size-10", !disabled && state === "empty" && "group-hover:border-primary group-hover:text-secondary-foreground")}>{k}</Bubble>
            <span className={cn("min-w-0 flex-1 break-words", large ? "text-base leading-relaxed sm:text-[1.0625rem]" : "text-[0.9375rem]")}>{options[k]}</span>
            {state === "correct" && <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-correct-ink"><Check className="size-4" aria-hidden="true" />{picked ? "Your answer" : "Correct"}</span>}
            {state === "wrong" && <span className="flex shrink-0 items-center gap-1 text-xs font-semibold text-wrong-ink"><X className="size-4" aria-hidden="true" />Your answer</span>}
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
    <article className="overflow-hidden rounded-xl border bg-card shadow-card">
      <div className="p-5 sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 text-sm text-muted-foreground">
          <span><span className="font-medium text-secondary-foreground">{question.subject}</span><span aria-hidden="true"> / </span>{question.topic}</span>
          {meta}
        </div>
        <h2 className="mb-5 text-[1.0625rem] leading-relaxed font-semibold tracking-normal">{question.text}</h2>
        <OptionList name={name} options={question.options} value={picked} onChange={setPicked} disabled={pending || verdict !== null || disabled} correct={verdict?.correctOption} />
        <div aria-live="polite">
          {verdict && (
            <div className={cn("mt-4 flex animate-rise gap-3 rounded-xl p-4", verdict.isCorrect ? "bg-correct-soft" : "bg-wrong-soft")}>
              {verdict.isCorrect ? <CircleCheck className="mt-0.5 size-5 shrink-0 text-correct-ink" aria-hidden="true" /> : <CircleX className="mt-0.5 size-5 shrink-0 text-wrong-ink" aria-hidden="true" />}
              <div><p className={cn("font-semibold", verdict.isCorrect ? "text-correct-ink" : "text-wrong-ink")}>{verdict.isCorrect ? "Correct" : `Not quite. The answer is ${verdict.correctOption}.`}</p>{verdict.explanation && <p className="mt-1 leading-relaxed">{verdict.explanation}</p>}</div>
            </div>
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3 border-t bg-muted/40 px-5 py-3 sm:px-6">
        {!verdict && <Button onClick={check} disabled={!picked || pending || disabled}>{pending && <Spinner />}Check answer</Button>}
        {verdict && allowAgain && <Button variant="outline" onClick={() => { setVerdict(null); setPicked(null); }}>Try again</Button>}
        {verdict && !allowAgain && <span className="text-sm text-muted-foreground">{verdict.isCorrect ? "Done" : "Saved to your Mistake Vault"}</span>}
        {footer?.(verdict)}
      </div>
    </article>
  );
}
