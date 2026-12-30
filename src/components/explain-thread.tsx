"use client";

import { MessageCircleQuestion } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AiContent } from "@/components/ai-content";
import { LogoMark } from "@/components/brand";
import { LanguageSwitch } from "@/components/language-switch";
import { Thinking } from "@/components/thinking";
import { Button } from "@/components/ui/button";
import type { AiPayload } from "@/lib/ai-content";
import { apiFetch, useAction } from "@/lib/client";
import type { Lang } from "@/lib/types";

type Topic = { id: string; text: string; subject: string };
type Turn = { key: number; topic: Topic; answer: AiPayload | null };

/** Ask about a missed question and the explanation arrives as a reply. Each request goes to the same explain endpoint. */
export function ExplainThread({ topics, language: preferred }: { topics: Topic[]; language: Lang }) {
  const { pending, run } = useAction();
  const [language, setLanguage] = useState(preferred);
  const [turns, setTurns] = useState<Turn[]>([]);
  const count = useRef(0);
  const log = useRef<HTMLDivElement>(null);
  // Shows the start of the newest exchange, without moving the page itself.
  useEffect(() => { const box = log.current; const last = box?.lastElementChild as HTMLElement | null; if (box && last) box.scrollTo({ top: last.offsetTop - box.offsetTop - 16, behavior: "smooth" }); }, [turns]);
  const ask = async (topic: Topic) => {
    const key = ++count.current;
    setTurns((t) => [...t, { key, topic, answer: null }]);
    const answer = await run(() => apiFetch<AiPayload>("/api/ai/explain", "POST", { questionId: topic.id, language }));
    // A failed request shows a toast; its unanswered turn is removed so it can be asked again.
    setTurns((t) => (answer ? t.map((x) => (x.key === key ? { ...x, answer } : x)) : t.filter((x) => x.key !== key)));
  };
  return (
    <section className="overflow-hidden rounded-2xl border bg-card shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4"><div><h2 className="text-base font-semibold">Ask about a mistake</h2><p className="text-sm text-muted-foreground">Your latest unmastered questions</p></div><LanguageSwitch label="Explanation language" value={language} onChange={setLanguage} disabled={pending} /></div>
      {turns.length > 0 && (
        <div ref={log} role="log" aria-label="Explanations" className="grid max-h-[34rem] gap-5 overflow-y-auto bg-background p-4 sm:p-5">
          {turns.map((t) => (
            <div key={t.key} className="grid animate-rise gap-3">
              <p className="ml-auto max-w-[88%] rounded-2xl rounded-br-md bg-primary px-4 py-2.5 text-sm leading-relaxed text-primary-foreground">{t.topic.text}</p>
              <div className="flex items-start gap-2.5"><LogoMark className="size-7 max-sm:hidden" /><div className="min-w-0 flex-1 rounded-2xl rounded-tl-md border bg-card p-4">{t.answer ? <AiContent data={t.answer} /> : <Thinking label="Writing an explanation" />}</div></div>
            </div>
          ))}
        </div>
      )}
      <ul className="grid gap-1 p-2.5">
        {topics.map((t) => (
          <li key={t.id}><Button variant="ghost" disabled={pending} onClick={() => ask(t)} className="h-auto min-h-11 w-full justify-start gap-3 px-3 py-2.5 text-left whitespace-normal"><MessageCircleQuestion className="text-primary" aria-hidden="true" /><span className="min-w-0 flex-1"><span className="line-clamp-2 font-medium">{t.text}</span><span className="block text-xs font-normal text-muted-foreground">{t.subject}</span></span></Button></li>
        ))}
      </ul>
    </section>
  );
}
