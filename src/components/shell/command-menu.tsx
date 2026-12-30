"use client";

import { CornerDownLeft, FileSearch, Search, Users, type LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { NAV, type Area } from "./nav-config";

type Hit = { href: string; label: string; hint?: string; icon: LucideIcon };

/** Search from anywhere: jumps to a page, or runs the text against the question bank, the vault or the user list. */
export function CommandMenu({ area }: { area: Area }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [at, setAt] = useState(0);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen((o) => !o); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const q = text.trim();
  const pages: Hit[] = NAV[area].groups.flatMap((g) => g.items.map((i) => ({ href: i.href, label: i.label, hint: g.title, icon: i.icon }))).filter((p) => p.label.toLowerCase().includes(q.toLowerCase()));
  const param = encodeURIComponent(q);
  const searches: Hit[] = !q ? [] : area === "admin"
    ? [{ href: `/admin/questions?q=${param}&status=all`, label: `Questions with “${q}”`, icon: FileSearch }, { href: `/admin/users?q=${param}`, label: `Users matching “${q}”`, icon: Users }]
    : [{ href: `/dashboard/practice?q=${param}`, label: `Practice questions with “${q}”`, icon: FileSearch }, { href: `/dashboard/mistakes?q=${param}&status=all`, label: `Your mistakes with “${q}”`, icon: FileSearch }];
  const hits = [...pages, ...searches];
  const current = Math.min(at, hits.length - 1);
  const change = (o: boolean) => { setOpen(o); setText(""); setAt(0); };
  const go = (h?: Hit) => { if (h) { change(false); router.push(h.href); } };

  return (
    <>
      <button type="button" onClick={() => change(true)} aria-label="Search" className="flex h-10 items-center gap-2.5 rounded-lg text-sm text-muted-foreground transition-colors outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 max-lg:w-10 max-lg:justify-center lg:w-80 lg:border lg:bg-background lg:px-3 lg:hover:border-input">
        <Search className="size-4.5 shrink-0 lg:size-4" aria-hidden="true" /><span className="max-lg:sr-only">{area === "admin" ? "Search pages, questions, users" : "Search pages and questions"}</span>
        <kbd className="ml-auto rounded border bg-card px-1.5 py-0.5 font-sans text-xs max-lg:hidden">Ctrl K</kbd>
      </button>
      <Dialog open={open} onOpenChange={change}>
        <DialogContent showCloseButton={false} className="top-24 translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-xl">
          <DialogTitle className="sr-only">Search</DialogTitle><DialogDescription className="sr-only">Type to find a page or search questions. Use the arrow keys and Enter.</DialogDescription>
          <div className="flex items-center gap-3 border-b px-4">
            <Search className="size-4.5 shrink-0 text-muted-foreground" aria-hidden="true" />
            <input
              autoFocus value={text} maxLength={120} onChange={(e) => { setText(e.target.value); setAt(0); }} placeholder="Where to, or what to look for?" aria-label="Search text"
              role="combobox" aria-expanded="true" aria-controls="command-hits" aria-activedescendant={hits.length ? `hit-${current}` : undefined} className="h-14 w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted-foreground"
              onKeyDown={(e) => {
                if (e.key === "ArrowDown") { e.preventDefault(); setAt((current + 1) % hits.length); }
                else if (e.key === "ArrowUp") { e.preventDefault(); setAt((current - 1 + hits.length) % hits.length); }
                else if (e.key === "Enter" && !e.nativeEvent.isComposing) { e.preventDefault(); go(hits[current]); }
              }}
            />
          </div>
          <ul id="command-hits" role="listbox" aria-label="Results" className="max-h-80 overflow-y-auto p-2">
            {hits.map((h, i) => (
              <li key={h.href} id={`hit-${i}`} role="option" aria-selected={i === current} onMouseMove={() => i !== current && setAt(i)} onClick={() => go(h)}
                className={cn("flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-3 text-sm", i === current && "bg-secondary text-secondary-foreground")}>
                <h.icon className="size-4 shrink-0" aria-hidden="true" /><span className="min-w-0 flex-1 truncate font-medium">{h.label}</span>
                {i === current ? <CornerDownLeft className="size-4" aria-hidden="true" /> : h.hint && <span className="text-xs text-muted-foreground">{h.hint}</span>}
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  );
}
