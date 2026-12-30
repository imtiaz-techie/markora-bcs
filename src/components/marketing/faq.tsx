import { Plus } from "lucide-react";

export function Faq({ items }: { items: [question: string, answer: string][] }) {
  return (
    <div className="divide-y border-y">
      {items.map(([q, a]) => (
        <details key={q} className="group">
          <summary className="flex min-h-16 list-none items-center justify-between gap-4 rounded-md py-4 text-base font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring/50 sm:text-lg">{q}<Plus className="size-5 shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-45" aria-hidden="true" /></summary>
          <p className="max-w-[64ch] pb-6 leading-relaxed text-muted-foreground">{a}</p>
        </details>
      ))}
    </div>
  );
}
