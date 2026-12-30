"use client";

import { CalendarRange, ScanSearch } from "lucide-react";
import { useState } from "react";
import { AiContent } from "@/components/ai-content";
import { LanguageSwitch } from "@/components/language-switch";
import { Spinner } from "@/components/spinner";
import { Thinking } from "@/components/thinking";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { AiPayload } from "@/lib/ai-content";
import { apiFetch, useAction } from "@/lib/client";
import type { Lang } from "@/lib/types";

type Kind = "WEAKNESS" | "STRATEGY";
const COPY = {
  WEAKNESS: { icon: ScanSearch, title: "Weakness analysis", description: "Where your marks are going, topic by topic", make: "Analyse my results", empty: "Reads every answer from your recent exams and ranks the topics that cost you most." },
  STRATEGY: { icon: CalendarRange, title: "Study strategy", description: "A seven-day plan built on your weakest topics", make: "Plan my week", empty: "Turns those weak topics into one clear task for each of the next seven days." },
};

export function AiReports({ initial, language: preferred }: { initial: { weakness: AiPayload | null; strategy: AiPayload | null }; language: Lang }) {
  const [language, setLanguage] = useState<Lang>(preferred);
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-base font-semibold">Your reports</h2><LanguageSwitch label="Report language" value={language} onChange={setLanguage} /></div>
      <Report kind="WEAKNESS" initial={initial.weakness} language={language} />
      <Report kind="STRATEGY" initial={initial.strategy} language={language} />
    </div>
  );
}

function Report({ kind, initial, language }: { kind: Kind; initial: AiPayload | null; language: Lang }) {
  const { pending, run } = useAction();
  const [data, setData] = useState(initial);
  const c = COPY[kind];
  return (
    <section className="overflow-hidden rounded-2xl border bg-card shadow-card">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-b px-5 py-4 sm:px-6">
        <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-secondary-foreground"><c.icon className="size-5" aria-hidden="true" /></span>
        <div className="min-w-48 flex-1"><h3 className="font-semibold">{c.title}</h3><p className="text-sm text-muted-foreground">{c.description}</p></div>
        <Button variant={data ? "outline" : "default"} disabled={pending} onClick={async () => {
          const r = await run(() => apiFetch<AiPayload>("/api/ai/weakness-analysis", "POST", { kind, language }));
          if (r) setData(r);
        }}>{pending && <Spinner />}{data ? "Update" : c.make}</Button>
      </div>
      <div aria-live="polite" aria-busy={pending} className="p-5 sm:p-6">
        {pending ? <div className="grid gap-5"><Thinking label="Reading your results" /><Skeleton className="h-6 w-2/3" /><div className="grid gap-3 md:grid-cols-2"><Skeleton className="h-28" /><Skeleton className="h-28" /></div></div> : data ? <AiContent data={data} /> : <p className="max-w-[56ch] text-muted-foreground">{c.empty}</p>}
      </div>
    </section>
  );
}
