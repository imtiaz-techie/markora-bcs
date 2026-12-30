import { Info, Sparkles } from "lucide-react";
import { Bubble } from "@/components/brand";
import { formatDateTime } from "@/lib/dates";
import type { AiPayload } from "@/lib/ai-content";

function SourceNote({ data }: { data: AiPayload }) {
  return data.source === "OPENAI" ? (
    <p className="flex items-start gap-2 text-sm text-muted-foreground"><Sparkles className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />Written by an AI model on {formatDateTime(data.createdAt)}. Check important facts.</p>
  ) : (
    <p className="flex items-start gap-2 rounded-lg bg-review-soft p-3 text-sm text-review-ink"><Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" /><span><strong className="font-semibold">{data.kind === "EXPLANATION" ? "Fallback explanation" : "Fallback report"}.</strong> No AI model wrote this. It was built by fixed rules from {data.kind === "EXPLANATION" ? "the stored explanation" : "your results"} on {formatDateTime(data.createdAt)}.</span></p>
  );
}
const Points = ({ items }: { items: string[] }) => <ul className="grid gap-2.5 border-t pt-5">{items.map((p) => <li key={p} className="flex gap-3"><span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-teal" />{p}</li>)}</ul>;

export function AiContent({ data }: { data: AiPayload }) {
  return (
    <div className="grid gap-5">
      <div lang={data.language === "BN" ? "bn" : "en"} className="grid gap-5 leading-relaxed">
        {data.kind === "WEAKNESS" && (
          <>
            <p className="max-w-[52ch] text-xl leading-snug font-semibold">{data.content.headline}</p>
            <ol className="grid gap-3 md:grid-cols-2">
              {data.content.weakAreas.map((w, i) => (
                <li key={w.area} className="rounded-xl border bg-background p-4"><p className="flex items-center gap-2.5 font-semibold"><Bubble state="wrong" className="size-6 text-xs">{i + 1}</Bubble>{w.area}</p><p className="mt-2 text-sm font-medium text-wrong-ink">{w.evidence}</p><p className="mt-2 text-[0.9375rem] text-muted-foreground">{w.advice}</p></li>
              ))}
            </ol>
            {data.content.patterns.length > 0 && <Points items={data.content.patterns} />}
          </>
        )}
        {data.kind === "STRATEGY" && (
          <>
            <p className="max-w-[52ch] text-xl leading-snug font-semibold">{data.content.headline}</p>
            <ol>
              {data.content.plan.map((d, i) => (
                <li key={d.day} className="relative flex gap-4 pb-6 last:pb-0">
                  {i < data.content.plan.length - 1 && <span aria-hidden="true" className="absolute top-8 bottom-0 left-4 w-px bg-input" />}
                  <Bubble state={i === 0 ? "filled" : "empty"} className="relative size-8">{i + 1}</Bubble>
                  <div className="min-w-0 pt-0.5"><p className="text-xs font-medium text-muted-foreground">{d.day}</p><p className="font-semibold">{d.focus}</p><p className="text-[0.9375rem] text-muted-foreground">{d.task}</p></div>
                </li>
              ))}
            </ol>
            <Points items={data.content.examTactics} />
          </>
        )}
        {data.kind === "EXPLANATION" && (
          <dl className="grid gap-4">
            {([["Correct answer", "সঠিক উত্তর", data.content.correctAnswer], ["Why it is right", "কেন সঠিক", data.content.why], ["In simple words", "সহজ কথায়", data.content.simply], ["Example", "উদাহরণ", data.content.example]] as const).map(([en, bn, text], i) => (
              <div key={en}><dt className="text-xs font-semibold text-secondary-foreground">{data.language === "BN" ? bn : en}</dt><dd className={i === 0 ? "mt-0.5 font-semibold" : "mt-0.5"}>{text}</dd></div>
            ))}
          </dl>
        )}
      </div>
      <SourceNote data={data} />
    </div>
  );
}
