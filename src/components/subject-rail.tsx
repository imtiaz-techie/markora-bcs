import Link from "next/link";
import { withParams } from "@/components/common";
import { cn } from "@/lib/utils";
import type { Taxonomy } from "@/server/questions";

const link = "flex min-h-10 items-center rounded-lg px-3 py-2 text-sm outline-none transition-colors hover:bg-card focus-visible:ring-3 focus-visible:ring-ring/50";

/** Browsing by subject on wide screens. The open subject shows its topics underneath. */
export function SubjectRail({ taxonomy, path, params }: { taxonomy: Taxonomy; path: string; params: Record<string, string | undefined> }) {
  const go = (subjectId: string, topicId = "") => withParams(path, params, { subjectId, topicId, page: "" });
  return (
    <nav aria-label="Subjects" className="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto pr-1 [scrollbar-width:thin] max-lg:hidden">
      <h2 className="mb-2 px-3 text-base font-semibold">Subjects</h2>
      <ul className="space-y-0.5">
        <li><Link href={go("")} aria-current={!params.subjectId ? "true" : undefined} className={cn(link, "text-muted-foreground", !params.subjectId && "bg-card font-semibold text-foreground shadow-card")}>All subjects</Link></li>
        {taxonomy.map((s) => {
          const open = s.id === params.subjectId;
          return (
            <li key={s.id}>
              <Link href={go(s.id)} aria-current={open && !params.topicId ? "true" : undefined} className={cn(link, "text-muted-foreground", open && "bg-card font-semibold text-foreground shadow-card")}>{s.name}</Link>
              {open && s.topics.length > 0 && <ul className="my-1 ml-4 border-l pl-2">{s.topics.map((t) => <li key={t.id}><Link href={go(s.id, t.id)} aria-current={t.id === params.topicId ? "true" : undefined} className={cn(link, "min-h-9 py-1.5 text-muted-foreground", t.id === params.topicId && "font-semibold text-secondary-foreground")}>{t.name}</Link></li>)}</ul>}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
