import { ChevronLeft, ChevronRight, Lock, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export function PageHeader({ title, description, children }: { title: string; description?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 max-w-[65ch] text-muted-foreground">{description}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </div>
  );
}

export function Panel({ title, description, action, className, children }: { title?: string; description?: React.ReactNode; action?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <section className={cn("min-w-0 rounded-xl border bg-card p-4 sm:p-6", className)}>
      {(title || action) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-lg font-semibold">{title}</h2>}
            {description && <p className="text-sm text-muted-foreground">{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, note, className }: { label: string; value: React.ReactNode; note?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("min-w-0 rounded-xl border bg-card p-4", className)}>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-heading text-2xl leading-tight font-bold sm:text-3xl">{value}</dd>
      {note && <dd className="mt-1 text-sm text-muted-foreground">{note}</dd>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children, action }: { icon: LucideIcon; title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed bg-card px-6 py-12 text-center">
      <Icon className="size-8 text-muted-foreground" aria-hidden="true" />
      <h2 className="mt-3 text-lg font-semibold">{title}</h2>
      {children && <p className="mt-1 max-w-[48ch] text-muted-foreground">{children}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function LinkButton({ href, variant, size, className, children }: { href: string; variant?: "default" | "outline" | "secondary" | "ghost"; size?: "default" | "sm" | "lg"; className?: string; children: React.ReactNode }) {
  return <Link href={href} className={cn(buttonVariants({ variant, size }), className)}>{children}</Link>;
}

export function ProGate({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-xl border bg-secondary/60 p-4 sm:flex-row sm:items-center sm:p-5">
      <Lock className="size-5 shrink-0 text-secondary-foreground" aria-hidden="true" />
      <div className="flex-1">
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-muted-foreground">{children}</p>
      </div>
      <LinkButton href="/dashboard/subscription" size="sm">See Pro</LinkButton>
    </div>
  );
}

const toneClass = {
  neutral: "bg-muted text-muted-foreground", primary: "bg-secondary text-secondary-foreground", good: "bg-correct-soft text-correct-ink",
  bad: "bg-wrong-soft text-wrong-ink", warn: "bg-review-soft text-review-ink",
};
export function Tag({ tone = "neutral", children }: { tone?: keyof typeof toneClass; children: React.ReactNode }) {
  return <span className={cn("inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-sm font-medium whitespace-nowrap [&_svg]:size-3.5", toneClass[tone])}>{children}</span>;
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

/** Keeps the current filters while changing the page. */
export function Pagination({ path, params, page, pages }: { path: string; params: Record<string, string | undefined>; page: number; pages: number }) {
  if (pages <= 1) return null;
  const href = (p: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v && k !== "page") q.set(k, v);
    q.set("page", String(p));
    return `${path}?${q}`;
  };
  const cls = buttonVariants({ variant: "outline", size: "sm" });
  return (
    <nav aria-label="Pages" className="mt-6 flex items-center justify-between gap-3">
      {page > 1 ? <Link className={cls} href={href(page - 1)}><ChevronLeft aria-hidden="true" />Previous</Link> : <span />}
      <span className="text-sm text-muted-foreground">Page {page} of {pages}</span>
      {page < pages ? <Link className={cls} href={href(page + 1)}>Next<ChevronRight aria-hidden="true" /></Link> : <span />}
    </nav>
  );
}

/** Next passes repeated query keys as arrays; pages only ever use the first. */
export async function readParams(searchParams: Promise<Record<string, string | string[] | undefined>>): Promise<Record<string, string | undefined>> {
  return Object.fromEntries(Object.entries(await searchParams).map(([k, v]) => [k, Array.isArray(v) ? v[0] : v]));
}
