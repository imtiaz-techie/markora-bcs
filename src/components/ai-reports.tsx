"use client";

import { useState } from "react";
import { AiContent } from "@/components/ai-content";
import { Panel } from "@/components/common";
import { Spinner } from "@/components/spinner";
import { Button } from "@/components/ui/button";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Skeleton } from "@/components/ui/skeleton";
import type { AiPayload } from "@/lib/ai-content";
import { apiFetch, useAction } from "@/lib/client";
import type { Lang } from "@/lib/types";

type Kind = "WEAKNESS" | "STRATEGY";
const COPY: Record<Kind, { title: string; description: string; make: string }> = {
  WEAKNESS: { title: "Weakness analysis", description: "Where your marks are going, topic by topic", make: "Analyse my results" },
  STRATEGY: { title: "Study strategy", description: "A seven-day plan built on your weakest topics", make: "Plan my week" },
};

export function AiReports({ initial, language: preferred }: { initial: { weakness: AiPayload | null; strategy: AiPayload | null }; language: Lang }) {
  const [language, setLanguage] = useState<Lang>(preferred);
  return (
    <>
      <div className="flex items-center gap-3"><label htmlFor="report-language" className="text-sm font-medium">Report language</label>
        <NativeSelect id="report-language" className="w-36" value={language} onChange={(e) => setLanguage(e.target.value as Lang)}><NativeSelectOption value="BN">বাংলা</NativeSelectOption><NativeSelectOption value="EN">English</NativeSelectOption></NativeSelect></div>
      <Report kind="WEAKNESS" initial={initial.weakness} language={language} />
      <Report kind="STRATEGY" initial={initial.strategy} language={language} />
    </>
  );
}

function Report({ kind, initial, language }: { kind: Kind; initial: AiPayload | null; language: Lang }) {
  const { pending, run } = useAction();
  const [data, setData] = useState(initial);
  const c = COPY[kind];
  return (
    <Panel title={c.title} description={c.description} action={
      <Button size="sm" variant={data ? "outline" : "default"} disabled={pending} onClick={async () => {
        const r = await run(() => apiFetch<AiPayload>("/api/ai/weakness-analysis", "POST", { kind, language }));
        if (r) setData(r);
      }}>{pending && <Spinner />}{data ? "Update" : c.make}</Button>
    }>
      <div aria-live="polite" aria-busy={pending}>
        {pending ? <div className="space-y-3"><Skeleton className="h-6 w-2/3" /><Skeleton className="h-16" /><Skeleton className="h-16" /></div> : data ? <AiContent data={data} /> : <p className="text-muted-foreground">Nothing generated yet.</p>}
      </div>
    </Panel>
  );
}
