import type { Breakdown, OptionKey } from "./types";

export type AnswerRow = { subject: string; topic: string; selected: OptionKey | null; isCorrect: boolean | null };

/** Groups scored answers by subject or topic, weakest first. */
export function breakdown(rows: AnswerRow[], by: "subject" | "topic"): Breakdown[] {
  const groups = new Map<string, Breakdown>();
  for (const r of rows) {
    const key = by === "subject" ? r.subject : `${r.subject}\u0000${r.topic}`;
    let g = groups.get(key);
    if (!g) {
      g = { name: by === "subject" ? r.subject : r.topic, subject: r.subject, total: 0, correct: 0, incorrect: 0, unanswered: 0, accuracy: 0 };
      groups.set(key, g);
    }
    g.total++;
    if (r.selected === null) g.unanswered++;
    else if (r.isCorrect) g.correct++;
    else g.incorrect++;
  }
  return [...groups.values()]
    .map((g) => ({ ...g, accuracy: Math.round((g.correct / g.total) * 100) }))
    .sort((a, b) => a.accuracy - b.accuracy || b.total - a.total || a.name.localeCompare(b.name));
}

type ResultSummary = {
  correct: number; incorrect: number; unanswered: number; percentage: number;
  incorrectPenalty: number; timeTakenSeconds: number; durationSeconds: number;
};

/** Plain-language observations drawn only from the numbers passed in. */
export function buildInsights(r: ResultSummary, subjects: Breakdown[], previousPercentage: number | null): string[] {
  const out: string[] = [];
  const total = r.correct + r.incorrect + r.unanswered;
  const lost = r.incorrect * r.incorrectPenalty;
  if (lost > 0) {
    out.push(`Negative marking cost you ${lost} marks across ${r.incorrect} wrong ${r.incorrect === 1 ? "answer" : "answers"}.`);
  }
  if (previousPercentage !== null) {
    const diff = Math.round((r.percentage - previousPercentage) * 10) / 10;
    if (diff > 0) out.push(`You scored ${diff} percentage points higher than in your previous exam.`);
    else if (diff < 0) out.push(`You scored ${Math.abs(diff)} percentage points lower than in your previous exam.`);
    else out.push("You matched the score of your previous exam.");
  }
  const weakest = subjects[0];
  const strongest = subjects.at(-1);
  if (weakest && strongest && weakest.accuracy < strongest.accuracy) {
    out.push(`${strongest.name} was your strongest subject (${strongest.accuracy}%). ${weakest.name} needs the most work (${weakest.accuracy}%).`);
  }
  if (total > 0 && r.unanswered / total >= 0.2) {
    const unusedMin = Math.floor((r.durationSeconds - r.timeTakenSeconds) / 60);
    out.push(
      unusedMin >= 5
        ? `You left ${r.unanswered} questions blank with ${unusedMin} minutes unused. A second pass could pick up marks.`
        : `You left ${r.unanswered} questions blank. Work on pace so you reach every question.`,
    );
  }
  return out;
}

export type Level = "strong" | "close" | "weak";
export const LEVEL_LABEL: Record<Level, string> = { strong: "On track", close: "Close", weak: "Weak" };
/** Rates accuracy against the platform's own pass line: at or above it, within 15 points of it, or further below. */
export function performanceLevel(accuracy: number, passPercentage: number): Level {
  if (accuracy >= passPercentage) return "strong";
  return accuracy >= passPercentage - 15 ? "close" : "weak";
}
