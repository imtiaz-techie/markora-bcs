import { ArrowDownRight, ArrowUpRight, ChevronLeft, ChevronRight, Crown, Lock, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export function PageHeader({ title, description, meta, children }: { title: string; description?: React.ReactNode; meta?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-4 lg:mb-8">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2"><h1 className="text-2xl font-bold sm:text-[1.75rem] sm:leading-tight">{title}</h1>{meta}</div>
        {description && <p className="mt-1.5 max-w-[62ch] text-[0.9375rem] text-muted-foreground">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

/** A heading for content that sits directly on the page background. */
export function SectionHeader({ title, description, action, className }: { title: string; description?: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-x-4 gap-y-2", className)}>
      <div className="min-w-0">
        <h2 className="text-base font-semibold">{title}</h2>
        {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function Panel({ title, description, action, className, id, children }: { title?: string; description?: React.ReactNode; action?: React.ReactNode; className?: string; id?: string; children: React.ReactNode }) {
  return (
    <section id={id} className={cn("min-w-0 rounded-xl border bg-card p-5 shadow-card sm:p-6", className)}>
      {(title || action) && <SectionHeader title={title ?? ""} description={description} action={action} className="mb-5 items-start" />}
      {children}
    </section>
  );
}

/** The dark brand surface. Used once per page at most, for the thing that matters most there. */
export function NavyPanel({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <section className={cn("relative isolate min-w-0 overflow-hidden rounded-2xl bg-navy p-5 text-navy-ink sm:p-7 dark:ring-1 dark:ring-navy-line", className)}>
      <div aria-hidden="true" className="bubble-field absolute inset-y-0 right-0 -z-10 w-2/3 text-navy-line/70 [mask-image:linear-gradient(to_left,black,transparent)]" />
      {children}
    </section>
  );
}

export function StatCard({ icon: Icon, label, value, note, trend, accent = "violet" }: {
  icon: LucideIcon; label: string; value: React.ReactNode; note?: React.ReactNode; accent?: "violet" | "teal" | "amber" | "slate";
  /** Change against the previous exam, in points. Leave out when there is nothing to compare with. */
  trend?: number | null;
}) {
  const tone = { violet: "bg-secondary text-secondary-foreground", teal: "bg-teal-soft text-teal-ink", amber: "bg-review-soft text-review-ink", slate: "bg-muted text-muted-foreground" }[accent];
  const Arrow = (trend ?? 0) < 0 ? ArrowDownRight : ArrowUpRight;
  return (
    <div className="flex min-w-0 flex-col rounded-xl border bg-card p-4 shadow-card sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <dt className="text-sm font-medium text-muted-foreground">{label}</dt>
        <span className={cn("grid size-8 shrink-0 place-items-center rounded-lg", tone)}><Icon className="size-4" aria-hidden="true" /></span>
      </div>
      <dd className="mt-2 flex flex-wrap items-baseline gap-x-2 text-2xl font-bold tracking-tight tabular-nums sm:text-[1.75rem]">
        {value}
        {trend ? <span className={cn("inline-flex items-center text-sm font-semibold tracking-normal", trend < 0 ? "text-wrong-ink" : "text-correct-ink")}><Arrow className="size-4" aria-hidden="true" />{Math.abs(trend)} pts</span> : null}
      </dd>
      {note && <dd className="mt-1 text-sm text-muted-foreground">{note}</dd>}
    </div>
  );
}

/** Several small numbers in one ruled strip, for places where separate cards would be too loud. */
export function StatStrip({ items, className }: { items: { label: string; value: React.ReactNode; note?: React.ReactNode }[]; className?: string }) {
  return (
    <dl className={cn("grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border shadow-card", items.length > 5 ? "sm:grid-cols-3 xl:grid-cols-6" : "sm:grid-flow-col sm:auto-cols-fr sm:grid-cols-none", className)}>
      {items.map((s) => (
        <div key={s.label} className="min-w-0 bg-card px-4 py-3.5 max-sm:last:odd:col-span-2 sm:px-5">
          <dt className="text-xs font-medium text-muted-foreground">{s.label}</dt>
          <dd className="mt-1 text-lg leading-tight font-semibold tabular-nums sm:text-xl">{s.value}</dd>
          {s.note && <dd className="mt-0.5 text-xs text-muted-foreground">{s.note}</dd>}
        </div>
      ))}
    </dl>
  );
}

const meterTone = { violet: "bg-primary", teal: "bg-teal", good: "bg-correct", warn: "bg-review", bad: "bg-wrong" };
/** A labelled progress bar. `mark` draws a thin line, for example at the pass line. */
export function Meter({ value, label, tone = "violet", mark, className, track, still }: { value: number; label?: string; tone?: keyof typeof meterTone; mark?: number; className?: string; track?: string; /** Skips the entrance, for long tables. */ still?: boolean }) {
  const width = Math.min(100, Math.max(0, value));
  return (
    <div className={cn("relative h-2", className)} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
      <div className={cn("h-full overflow-hidden rounded-full bg-muted", track)}><div data-fill className={cn("h-full origin-left rounded-full", !still && "animate-grow-x", meterTone[tone])} style={{ width: `${width}%` }} /></div>
      {mark !== undefined && <span className="absolute -inset-y-1 w-0.5 rounded-full bg-foreground/45" style={{ left: `${mark}%` }} />}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children, action, className }: { icon: LucideIcon; title: string; children?: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("relative isolate flex flex-col items-center overflow-hidden rounded-xl border bg-card px-6 py-14 text-center shadow-card", className)}>
      <div aria-hidden="true" className="bubble-field absolute inset-0 -z-10 text-border [mask-image:radial-gradient(closest-side,transparent_35%,black)]" />
      <span className="grid size-12 place-items-center rounded-full bg-secondary text-secondary-foreground"><Icon className="size-5.5" aria-hidden="true" /></span>
      <h2 className="mt-4 text-lg font-semibold">{title}</h2>
      {children && <p className="mt-1 max-w-[46ch] text-balance text-muted-foreground">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function LinkButton({ href, variant, size, className, children }: { href: string; variant?: "default" | "outline" | "secondary" | "ghost"; size?: "default" | "sm" | "lg"; className?: string; children: React.ReactNode }) {
  return <Link href={href} className={cn(buttonVariants({ variant, size }), className)}>{children}</Link>;
}

export function ProGate({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col items-start gap-4 rounded-xl border border-primary/20 bg-secondary/70 p-5 sm:flex-row sm:items-center", className)}>
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-card text-secondary-foreground shadow-card"><Lock className="size-4.5" aria-hidden="true" /></span>
      <div className="flex-1">
        <p className="font-semibold">{title}</p>
        <p className="mt-0.5 text-sm text-muted-foreground">{children}</p>
      </div>
      <LinkButton href="/dashboard/subscription" size="sm">See Pro</LinkButton>
    </div>
  );
}

const toneClass = {
  neutral: "bg-muted text-muted-foreground", primary: "bg-secondary text-secondary-foreground", good: "bg-correct-soft text-correct-ink",
  bad: "bg-wrong-soft text-wrong-ink", warn: "bg-review-soft text-review-ink", teal: "bg-teal-soft text-teal-ink",
};
export function Tag({ tone = "neutral", className, children }: { tone?: keyof typeof toneClass; className?: string; children: React.ReactNode }) {
  return <span className={cn("inline-flex h-6 items-center gap-1 rounded-md px-2 text-xs font-semibold whitespace-nowrap [&_svg]:size-3.5", toneClass[tone], className)}>{children}</span>;
}

export function PlanBadge({ plan }: { plan: "FREE" | "PRO" }) {
  return plan === "PRO" ? <Tag tone="primary"><Crown aria-hidden="true" />Pro</Tag> : <Tag>Free</Tag>;
}

export function Field({ label, name, error, hint, children, className }: { label: string; name: string; error?: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("grid content-start gap-1.5", className)}>
      <Label htmlFor={name}>{label}</Label>
      {children}
      {error ? <p id={`${name}-note`} className="text-sm text-destructive">{error}</p> : hint && <p id={`${name}-note`} className="text-sm text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** Builds a link that keeps the current filters. An empty value removes that filter. */
export function withParams(path: string, params: Record<string, string | undefined>, changes: Record<string, string>) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...params, ...changes })) if (v) q.set(k, v);
  return q.size ? `${path}?${q}` : path;
}

/** Keeps the current filters while changing the page. */
export function Pagination({ path, params, page, pages, total }: { path: string; params: Record<string, string | undefined>; page: number; pages: number; total?: number }) {
  if (pages <= 1) return null;
  const href = (p: number) => withParams(path, params, { page: String(p) });
  const cls = buttonVariants({ variant: "outline", size: "sm" });
  return (
    <nav aria-label="Pages" className="mt-5 flex items-center justify-between gap-3">
      <p className="text-sm text-muted-foreground tabular-nums">Page {page} of {pages}{total !== undefined && <span className="max-sm:hidden">, {total} in total</span>}</p>
      <div className="flex gap-2">
        {page > 1 && <Link className={cls} href={href(page - 1)}><ChevronLeft aria-hidden="true" />Previous</Link>}
        {page < pages && <Link className={cls} href={href(page + 1)}>Next<ChevronRight aria-hidden="true" /></Link>}
      </div>
    </nav>
  );
}

/** A row of links that switches one filter, for choices worth seeing at once. */
export function FilterTabs({ label, path, params, name, options }: { label: string; path: string; params: Record<string, string | undefined>; name: string; options: { value: string; label: string; count?: number }[] }) {
  const current = params[name] ?? "";
  return (
    <nav aria-label={label} className="flex w-fit max-w-full gap-1 overflow-x-auto rounded-lg bg-muted p-1">
      {options.map((o) => (
        <Link key={o.value} href={withParams(path, params, { [name]: o.value, page: "" })} aria-current={current === o.value ? "true" : undefined}
          className={cn("flex h-9 items-center gap-1.5 rounded-md px-3 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50", current === o.value && "bg-card text-foreground shadow-card")}>
          {o.label}{o.count !== undefined && <span className="text-xs text-muted-foreground tabular-nums">{o.count}</span>}
        </Link>
      ))}
    </nav>
  );
}

/** Next passes repeated query keys as arrays; pages only ever use the first. */
export async function readParams(searchParams: Promise<Record<string, string | string[] | undefined>>): Promise<Record<string, string | undefined>> {
  return Object.fromEntries(Object.entries(await searchParams).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
}
