"use client";

import { useState } from "react";
import { QuestionCard, type Verdict } from "@/components/question-card";
import { apiFetch, useAction } from "@/lib/client";
import type { PublicQuestion } from "@/lib/types";

export function PracticeList({ questions, disabled }: { questions: PublicQuestion[]; disabled: boolean }) {
  const { run } = useAction();
  // The limit is enforced by the server; this only stops offering buttons that would fail.
  const [remaining, setRemaining] = useState<number | null>(null);
  return (
    <div className="space-y-4">
      {questions.map((q) => (
        <QuestionCard key={q.id} question={q} disabled={disabled || remaining === 0} onCheck={async (selectedOption) => {
          const v = await run(() => apiFetch<Verdict & { remaining: number | null }>(`/api/practice/${q.id}/answer`, "POST", { selectedOption }), { refresh: true });
          if (v) setRemaining(v.remaining);
          return v;
        }} />
      ))}
    </div>
  );
}
