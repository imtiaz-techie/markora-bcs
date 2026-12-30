"use client";

import { Check, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Tag } from "@/components/common";
import { ExplainButton } from "@/components/explain-button";
import { QuestionCard, type Verdict } from "@/components/question-card";
import { apiFetch, useAction } from "@/lib/client";
import { formatDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { MistakeItem } from "@/server/mistakes";

type RetryVerdict = Verdict & { consecutiveCorrect: number; mastered: boolean; justMastered: boolean; remaining: number | null };

/** One dot per correct answer in a row. */
function MasteryPips({ done, streak, mastered }: { done: number; streak: number; mastered: boolean }) {
  if (mastered) return <Tag tone="good"><Check aria-hidden="true" />Mastered</Tag>;
  return (
    <span className="flex items-center gap-1.5">
      {Array.from({ length: streak }, (_, i) => <span key={i} aria-hidden="true" className={cn("size-3 rounded-full border-[1.5px]", i < done ? "border-correct bg-correct" : "border-input")} />)}
      <span className="ml-1 text-xs font-medium">{done} of {streak} in a row</span>
    </span>
  );
}

export function MistakeList({ items: initial, streak, canExplain, disabled }: { items: MistakeItem[]; streak: number; canExplain: boolean; disabled: boolean }) {
  const { run } = useAction();
  // Kept locally so a question that was just mastered stays on screen until the user moves on.
  const [items, setItems] = useState(initial);
  const [remaining, setRemaining] = useState<number | null>(null);
  return (
    <div className="space-y-4">
      {items.map((m) => (
        <QuestionCard<RetryVerdict>
          key={m.id} question={m.question} allowAgain disabled={disabled || remaining === 0}
          meta={<>
            <MasteryPips done={m.masteredAt ? streak : m.consecutiveCorrect} streak={streak} mastered={Boolean(m.masteredAt)} />
            <span className="w-full">{m.lastReason === "UNANSWERED" ? "Left blank" : "Answered wrong"} on {formatDate(m.lastMissedAt)}{m.timesMissed > 1 && `, missed ${m.timesMissed} times`}</span>
          </>}
          onCheck={async (selectedOption) => {
            const v = await run(() => apiFetch<RetryVerdict>(`/api/mistakes/${m.id}/retry`, "POST", { selectedOption }), { refresh: true });
            if (!v) return;
            setRemaining(v.remaining);
            const now = new Date().toISOString();
            setItems((all) => all.map((x) => (x.id === m.id ? { ...x, consecutiveCorrect: v.consecutiveCorrect, masteredAt: v.mastered ? (x.masteredAt ?? now) : null, retryCount: x.retryCount + 1, recentRetries: [{ isCorrect: v.isCorrect, createdAt: now }, ...x.recentRetries].slice(0, 5) } : x)));
            if (v.justMastered) toast.success("Mastered. Nice work.");
            return v;
          }}
          footer={(verdict) => (
            <>
              {m.retryCount > 0 && (
                <span className="flex items-center gap-1 text-sm text-muted-foreground">
                  {m.retryCount} {m.retryCount === 1 ? "retry" : "retries"}, latest first:
                  {m.recentRetries.map((t, i) => t.isCorrect ? <Check key={i} className="size-4 text-correct-ink" aria-label="right" /> : <X key={i} className="size-4 text-wrong-ink" aria-label="wrong" />)}
                </span>
              )}
              {canExplain && verdict && <ExplainButton questionId={m.question.id} />}
            </>
          )}
        />
      ))}
    </div>
  );
}
