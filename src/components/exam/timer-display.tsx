import { Timer } from "lucide-react";
import { formatClock } from "@/lib/dates";
import { cn } from "@/lib/utils";

/** Calm for most of the exam, amber for the last five minutes, red for the last one. */
export function TimerDisplay({ secondsLeft, durationSeconds }: { secondsLeft: number | null; durationSeconds: number }) {
  const s = secondsLeft ?? durationSeconds;
  const stage = s <= 60 ? "last" : s <= 300 ? "low" : "calm";
  return (
    <div className={cn("relative overflow-hidden rounded-lg px-3 py-1.5 transition-colors duration-500", stage === "calm" && "bg-muted", stage === "low" && "bg-review-soft text-review-ink", stage === "last" && "bg-wrong-soft text-wrong-ink")}>
      <p role="timer" data-testid="timer" aria-label="Time left" className="flex items-center gap-1.5 text-lg font-bold tabular-nums sm:text-xl"><Timer className="size-4.5" aria-hidden="true" />{secondsLeft === null ? "--:--" : formatClock(secondsLeft)}</p>
      <span aria-hidden="true" className={cn("absolute bottom-0 left-0 h-0.5", stage === "calm" ? "bg-primary" : stage === "low" ? "bg-review" : "bg-wrong")} style={{ width: `${Math.min(100, (s / durationSeconds) * 100)}%` }} />
      <span className="sr-only" role="status">{stage === "last" ? "Less than one minute left" : stage === "low" ? "Less than five minutes left" : ""}</span>
    </div>
  );
}
