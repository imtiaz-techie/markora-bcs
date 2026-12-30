"use client";

import { Sparkles } from "lucide-react";
import { useState } from "react";
import { AiContent } from "@/components/ai-content";
import { LanguageSwitch } from "@/components/language-switch";
import { Thinking } from "@/components/thinking";
import { Button } from "@/components/ui/button";
import type { AiPayload } from "@/lib/ai-content";
import { apiFetch, useAction } from "@/lib/client";
import type { Lang } from "@/lib/types";

/** Explains one missed question, in either language. */
export function ExplainButton({ questionId }: { questionId: string }) {
  const { pending, run } = useAction();
  const [data, setData] = useState<AiPayload | null>(null);
  const load = async (language?: Lang) => {
    const r = await run(() => apiFetch<AiPayload>("/api/ai/explain", "POST", { questionId, language }));
    if (r) setData(r);
  };
  if (!data) return pending ? <Thinking label="Writing an explanation" /> : <Button variant="outline" size="sm" onClick={() => load()}><Sparkles className="text-primary" aria-hidden="true" />Explain simply</Button>;
  return (
    <div className="w-full animate-rise rounded-xl border border-primary/25 bg-card p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><p className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="size-4 text-primary" aria-hidden="true" />Explained simply</p><LanguageSwitch value={data.language} onChange={load} disabled={pending} /></div>
      <div aria-busy={pending} className={pending ? "opacity-50" : undefined}><AiContent data={data} /></div>
    </div>
  );
}
