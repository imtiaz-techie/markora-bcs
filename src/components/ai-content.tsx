import { Info, Sparkles } from "lucide-react";
import { formatDateTime } from "@/lib/dates";
import type { AiPayload } from "@/lib/ai-content";

function SourceNote({ data }: { data: AiPayload }) {
  return data.source === "OPENAI" ? (
    <p className="flex items-start gap-2 text-sm text-muted-foreground"><Sparkles className="mt-0.5 size-4 shrink-0" aria-hidden="true" />Written by an AI model on {formatDateTime(data.createdAt)}. Check important facts.</p>
  ) : (
    <p className="flex items-start gap-2 rounded-lg bg-review-soft p-3 text-sm text-review-ink"><Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" /><span><strong className="font-semibold">{data.kind === "EXPLANATION" ? "Fallback explanation" : "Fallback report"}.</strong> No AI model wrote this. It was built by fixed rules from {data.kind === "EXPLANATION" ? "the stored explanation" : "your results"} on {formatDateTime(data.createdAt)}.</span></p>
  );
}

export function AiContent({ data }: { data: AiPayload }) {
  const lang = data.language === "BN" ? "bn" : "en";
  return (
    <div className="space-y-5">
      <SourceNote data={data} />
      <div lang={lang} className="space-y-5 leading-relaxed">
        {data.kind === "WEAKNESS" && (
          <>
            <p className="font-heading text-xl font-semibold">{data.content.headline}</p>
            <ul className="divide-y">{data.content.weakAreas.map((w) => <li key={w.area} className="py-3 first:pt-0"><p className="font-semibold">{w.area}</p><p className="text-muted-foreground">{w.evidence}</p><p className="mt-1">{w.advice}</p></li>)}</ul>
            {data.content.patterns.length > 0 && <ul className="list-disc space-y-1.5 pl-5 marker:text-primary">{data.content.patterns.map((p) => <li key={p}>{p}</li>)}</ul>}
          </>
        )}
        {data.kind === "STRATEGY" && (
          <>
            <p className="font-heading text-xl font-semibold">{data.content.headline}</p>
            <ol className="divide-y">{data.content.plan.map((d) => <li key={d.day} className="grid gap-1 py-3 first:pt-0 sm:grid-cols-[6rem_1fr]"><p className="font-heading font-semibold text-primary">{d.day}</p><div><p className="font-semibold">{d.focus}</p><p className="text-muted-foreground">{d.task}</p></div></li>)}</ol>
            <ul className="list-disc space-y-1.5 pl-5 marker:text-primary">{data.content.examTactics.map((t) => <li key={t}>{t}</li>)}</ul>
          </>
        )}
        {data.kind === "EXPLANATION" && (
          <dl className="space-y-4">
            {([["Correct answer", "সঠিক উত্তর", data.content.correctAnswer], ["Why it is right", "কেন সঠিক", data.content.why], ["In simple words", "সহজ কথায়", data.content.simply], ["Example", "উদাহরণ", data.content.example]] as const).map(([en, bn, text]) => (
              <div key={en}><dt className="text-sm text-muted-foreground">{data.language === "BN" ? bn : en}</dt><dd className="mt-0.5">{text}</dd></div>
            ))}
          </dl>
        )}
      </div>
    </div>
  );
}
