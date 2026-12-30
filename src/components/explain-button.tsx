"use client";

import { Sparkles } from "lucide-react";
import { useState } from "react";
import { AiContent } from "@/components/ai-content";
import { Spinner } from "@/components/spinner";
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
  if (!data) return <Button variant="outline" size="sm" disabled={pending} onClick={() => load()}>{pending ? <Spinner /> : <Sparkles aria-hidden="true" />}Explain simply</Button>;
  return (
    <div className="w-full rounded-xl border p-4">
      <div role="group" aria-label="Language" className="mb-4 flex items-center gap-2">
        {(["BN", "EN"] as const).map((l) => <Button key={l} size="sm" variant={data.language === l ? "default" : "outline"} aria-pressed={data.language === l} disabled={pending} onClick={() => data.language !== l && load(l)}>{l === "BN" ? "বাংলা" : "English"}</Button>)}
        {pending && <Spinner />}
      </div>
      <AiContent data={data} />
    </div>
  );
}
