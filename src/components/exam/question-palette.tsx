import { Flag } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ExamSession } from "@/server/exams";

type Question = ExamSession["questions"][number];
type State = "answered" | "seen" | "new";
const look: Record<State, string> = {
  answered: "border-primary bg-primary text-primary-foreground",
  seen: "border-foreground/45 bg-card text-foreground",
  new: "border-dashed border-input bg-muted/60 text-muted-foreground",
};
const NAME: Record<State, string> = { answered: "answered", seen: "seen but not answered", new: "not visited" };
const FlagDot = ({ className }: { className?: string }) => <span className={cn("grid size-4.5 place-items-center rounded-full bg-review text-navy", className)}><Flag className="size-2.5" aria-hidden="true" /></span>;

/** Every question at a glance. Shape and border differ as well as colour, so the states read in any light. */
export function QuestionPalette({ questions, index, visited, onGo }: { questions: Question[]; index: number; visited: ReadonlySet<string>; onGo: (i: number) => void }) {
  const stateOf = (q: Question): State => (q.selectedOption ? "answered" : visited.has(q.id) || q.markedForReview ? "seen" : "new");
  const count = (s: State) => questions.filter((q) => stateOf(q) === s).length;
  const legend = [["answered", "Answered"], ["seen", "Skipped"], ["new", "Not visited"]] as const;
  return (
    <>
      <ul className="mb-5 grid grid-cols-2 gap-x-3 gap-y-2.5 text-sm">
        {legend.map(([s, label]) => <li key={s} className="flex items-center gap-2"><span aria-hidden="true" className={cn("size-4.5 shrink-0 rounded-full border-[1.5px]", look[s])} /><span className="flex-1 text-muted-foreground">{label}</span><span className="font-semibold tabular-nums">{count(s)}</span></li>)}
        <li className="flex items-center gap-2"><FlagDot className="shrink-0" /><span className="flex-1 text-muted-foreground">For review</span><span className="font-semibold tabular-nums">{questions.filter((q) => q.markedForReview).length}</span></li>
      </ul>
      <ol className="grid grid-cols-6 gap-2.5 sm:grid-cols-10 lg:grid-cols-5">
        {questions.map((q, i) => {
          const s = stateOf(q);
          return (
            <li key={q.id}>
              <button
                type="button" onClick={() => onGo(i)} aria-current={i === index ? "true" : undefined} aria-label={`Question ${i + 1}, ${NAME[s]}${q.markedForReview ? ", marked for review" : ""}`}
                className={cn("relative grid size-11 place-items-center rounded-full border-[1.5px] text-sm font-semibold tabular-nums transition-colors outline-none hover:border-primary focus-visible:ring-3 focus-visible:ring-ring/50", look[s], i === index && "ring-2 ring-foreground ring-offset-2 ring-offset-card")}
              >
                {i + 1}{q.markedForReview && <FlagDot className="absolute -top-1 -right-1" />}
              </button>
            </li>
          );
        })}
      </ol>
    </>
  );
}
