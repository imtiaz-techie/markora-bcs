import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ href = "/", className }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2.5 rounded-md font-heading text-xl font-bold tracking-tight", className)}>
      <svg viewBox="0 0 32 32" className="size-8 text-primary" aria-hidden="true">
        <rect width="32" height="32" rx="7" fill="currentColor" />
        <g fill="none" className="stroke-primary-foreground" strokeWidth="2"><circle cx="10" cy="10" r="4" /><circle cx="22" cy="10" r="4" /><circle cx="10" cy="22" r="4" /></g>
        <circle cx="22" cy="22" r="5" className="fill-primary-foreground" />
      </svg>
      <span>Markora <span className="font-medium text-muted-foreground">BCS</span></span>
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
        "grid size-9 shrink-0 place-items-center rounded-full border-2 font-heading text-sm leading-none font-semibold transition-colors duration-150",
        state === "empty" && "border-sheet-line bg-card text-sheet-ink",
        state === "filled" && "border-primary bg-primary text-primary-foreground",
        state === "correct" && "border-correct bg-correct text-white dark:text-background",
        state === "wrong" && "border-wrong bg-wrong text-white dark:text-background",
        className,
      )}
    >
      {children}
    </span>
  );
}
