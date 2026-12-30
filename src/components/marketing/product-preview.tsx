import { Flag, Timer } from "lucide-react";
import { Bubble, LogoMark } from "@/components/brand";
import { cn } from "@/lib/utils";

const SUBJECTS = [["English", 78, "bg-correct"], ["Bangladesh Affairs", 64, "bg-correct"], ["Mathematics", 45, "bg-review"], ["Geography", 28, "bg-wrong"]] as const;
const POINTS = [[0, 92], [60, 80], [120, 84], [180, 58], [240, 50], [300, 26]];

function DashboardScreen() {
  const line = POINTS.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");
  return (
    <div className="flex h-full bg-background text-[0.6875rem] text-foreground">
      <div className="hidden w-32 shrink-0 flex-col gap-1.5 bg-navy p-3 sm:flex">
        <LogoMark className="mb-3 size-6" />
        {["w-14", "w-20", "w-16", "w-[4.5rem]", "w-14", "w-20"].map((w, i) => <div key={i} className={cn("flex h-6 items-center gap-2 rounded-md px-1.5", i === 0 && "bg-navy-raised")}><span className={cn("size-2.5 rounded-full border", i === 0 ? "border-violet bg-violet" : "border-navy-muted/60")} /><span className={cn("h-1.5 rounded-full", w, i === 0 ? "bg-navy-ink" : "bg-navy-line")} /></div>)}
      </div>
      <div className="grid min-w-0 flex-1 content-start gap-3 p-4 sm:p-5">
        <p className="text-base font-bold sm:text-lg">Good evening, Nusrat</p>
        <div className="grid grid-cols-3 gap-2.5">
          {[["Exams", "6"], ["Average", "58%"], ["Mastered", "34 of 81"]].map(([l, v]) => <div key={l} className="rounded-lg border bg-card p-2.5 shadow-card"><p className="text-muted-foreground">{l}</p><p className="mt-1 text-sm font-bold whitespace-nowrap sm:text-lg">{v}</p></div>)}
        </div>
        <div className="grid gap-2.5 md:grid-cols-[1.5fr_1fr]">
          <div className="rounded-lg border bg-card p-3 shadow-card">
            <p className="font-semibold">Score trend</p>
            <svg viewBox="-6 0 312 110" className="mt-2 w-full overflow-visible"><path d="M0 60H300" className="stroke-muted-foreground/50" strokeDasharray="4 4" /><path d={`${line} L300 110 L0 110Z`} className="fill-primary/10" /><path d={line} fill="none" className="stroke-primary" strokeWidth="2.5" strokeLinejoin="round" />{POINTS.map(([x, y]) => <circle key={x} cx={x} cy={y} r="4" className="fill-primary stroke-card" strokeWidth="2" />)}</svg>
          </div>
          <div className="rounded-lg border bg-card p-3 shadow-card max-md:hidden">
            <p className="font-semibold">Subjects</p>
            {SUBJECTS.map(([n, v, c]) => <div key={n} className="mt-2.5"><p className="flex justify-between"><span>{n}</span><span className="font-semibold">{v}%</span></p><div className="mt-1 h-1.5 rounded-full bg-muted"><div className={cn("h-full rounded-full", c)} style={{ width: `${v}%` }} /></div></div>)}
          </div>
        </div>
      </div>
    </div>
  );
}

function PhoneScreen() {
  return (
    <div className="flex h-full flex-col bg-card p-3.5 text-[0.6875rem] text-foreground">
      <div className="flex items-center justify-between"><span className="font-semibold">Quick run</span><span className="flex items-center gap-1 rounded-md bg-muted px-1.5 py-1 font-bold tabular-nums"><Timer className="size-3" />18:42</span></div>
      <div className="mt-2.5 h-1 rounded-full bg-muted"><div className="h-full w-2/5 rounded-full bg-primary" /></div>
      <p lang="bn" className="mt-4 text-[0.8125rem] font-semibold">বাংলাদেশের জাতীয় ফুল কোনটি?</p>
      <div lang="bn" className="mt-3 grid gap-1.5">{[["A", "গোলাপ"], ["B", "শাপলা"], ["C", "জবা"], ["D", "রজনীগন্ধা"]].map(([k, t]) => <div key={k} className={cn("flex items-center gap-2 rounded-lg border p-1.5", k === "B" && "border-primary bg-secondary")}><Bubble state={k === "B" ? "filled" : "empty"} className="size-6 text-[0.625rem]">{k}</Bubble>{t}</div>)}</div>
      <div className="mt-auto flex gap-1.5 pt-3"><span className="grid size-8 place-items-center rounded-lg border text-review-ink"><Flag className="size-3.5" /></span><span className="grid h-8 flex-1 place-items-center rounded-lg bg-primary font-semibold text-primary-foreground">Next</span></div>
    </div>
  );
}

/** Drawn with the product's own components and colours. The caption says the numbers are examples. */
export function ProductPreview() {
  return (
    <figure>
      <div aria-hidden="true" className="relative sm:pr-20 md:pr-40 lg:pr-44">
        <div className="overflow-hidden rounded-xl border bg-background shadow-float sm:rounded-2xl"><DashboardScreen /></div>
        <div className="absolute right-0 -bottom-10 hidden h-[23rem] w-44 overflow-hidden rounded-[1.75rem] border-[5px] border-navy bg-navy shadow-float sm:block lg:w-48 dark:border-navy-line"><div className="h-full overflow-hidden rounded-[1.375rem]"><PhoneScreen /></div></div>
      </div>
      <figcaption className="mt-4 text-sm text-navy-muted">Example screens with sample numbers.</figcaption>
    </figure>
  );
}
