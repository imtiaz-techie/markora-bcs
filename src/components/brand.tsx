import Link from "next/link";
import { cn } from "@/lib/utils";

/** Four answer bubbles, one filled in: the mark a candidate makes on an OMR sheet. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={cn("size-8 shrink-0", className)} aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="#6558e8" />
      <g fill="none" stroke="#fff" strokeWidth="2" strokeOpacity="0.7"><circle cx="10.5" cy="10.5" r="3.5" /><circle cx="21.5" cy="10.5" r="3.5" /><circle cx="10.5" cy="21.5" r="3.5" /></g>
      <circle cx="21.5" cy="21.5" r="4.75" fill="#fff" />
    </svg>
  );
}

export function Logo({ href = "/", className, tone = "default", compact }: { href?: string; className?: string; tone?: "default" | "navy"; compact?: boolean }) {
  return (
    <Link href={href} aria-label="Markora BCS" className={cn("inline-flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50", tone === "navy" && "text-navy-ink", className)}>
      <LogoMark />
      {!compact && <span className="text-[1.0625rem] font-bold tracking-tight whitespace-nowrap">Markora <span className={cn("font-medium", tone === "navy" ? "text-navy-muted" : "text-muted-foreground")}>BCS</span></span>}
    </Link>
  );
}

export type BubbleState = "empty" | "filled" | "correct" | "wrong";
/** An OMR answer bubble. The same mark is used for options, the question palette and results. */
export function Bubble({ children, state = "empty", className }: { children?: React.ReactNode; state?: BubbleState; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "grid size-9 shrink-0 place-items-center rounded-full border-[1.5px] text-sm leading-none font-semibold transition-colors duration-150",
        state === "empty" && "border-input bg-card text-muted-foreground",
        state === "filled" && "border-primary bg-primary text-primary-foreground",
        state === "correct" && "border-correct-ink bg-correct-ink text-card",
        state === "wrong" && "border-wrong bg-wrong text-white",
        className,
      )}
    >
      {children}
    </span>
  );
}
