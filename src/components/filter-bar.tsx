"use client";

import { Search } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { Taxonomy } from "@/server/questions";

type Choice = { name: string; label: string; options: { value: string; label: string }[] };

/** Filters live in the URL, so they survive refresh and can be shared. Any change returns to page 1. */
export function FilterBar({ params, taxonomy, choices = [], search }: { params: Record<string, string | undefined>; taxonomy?: Taxonomy; choices?: Choice[]; search?: string }) {
  const router = useRouter();
  const path = usePathname();
  const [pending, start] = useTransition();
  const go = (changes: Record<string, string>) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...params, page: "", ...changes })) if (v) q.set(k, v);
    start(() => router.push(q.size ? `${path}?${q}` : path));
  };
  const topics = taxonomy?.find((s) => s.id === params.subjectId)?.topics ?? [];
  const active = Object.entries(params).some(([k, v]) => v && k !== "page");
  return (
    <div className="mb-5 grid grid-cols-2 gap-2 aria-busy:opacity-70 sm:flex sm:flex-wrap sm:items-center" aria-busy={pending}>
      {search && (
        <form
          key={params.q ?? ""} role="search" className="relative col-span-2 sm:w-64"
          onSubmit={(e) => { e.preventDefault(); go({ q: String(new FormData(e.currentTarget).get("q")).trim() }); }}
        >
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input name="q" type="search" defaultValue={params.q} placeholder={search} aria-label={search} className="pl-9" enterKeyHint="search" />
        </form>
      )}
      {taxonomy && (
        <>
          <NativeSelect className="sm:w-52" aria-label="Subject" value={params.subjectId ?? ""} onChange={(e) => go({ subjectId: e.target.value, topicId: "" })}>
            <NativeSelectOption value="">All subjects</NativeSelectOption>
            {taxonomy.map((s) => <NativeSelectOption key={s.id} value={s.id}>{s.name}</NativeSelectOption>)}
          </NativeSelect>
          <NativeSelect className="sm:w-48" aria-label="Topic" value={params.topicId ?? ""} disabled={!topics.length} onChange={(e) => go({ topicId: e.target.value })}>
            <NativeSelectOption value="">{params.subjectId ? "All topics" : "Pick a subject first"}</NativeSelectOption>
            {topics.map((t) => <NativeSelectOption key={t.id} value={t.id}>{t.name}</NativeSelectOption>)}
          </NativeSelect>
        </>
      )}
      {choices.map((c) => (
        <NativeSelect key={c.name} className="sm:w-44" aria-label={c.label} value={params[c.name] ?? ""} onChange={(e) => go({ [c.name]: e.target.value })}>
          {c.options.map((o) => <NativeSelectOption key={o.value} value={o.value}>{o.label}</NativeSelectOption>)}
        </NativeSelect>
      ))}
      {active && <Button variant="ghost" onClick={() => start(() => router.push(path))}>Clear filters</Button>}
    </div>
  );
}
