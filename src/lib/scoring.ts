import type { OptionKey } from "./types";

export type MarkingRules = { correctMark: number; incorrectPenalty: number; passPercentage: number };
export type ScoredAnswer = { selected: OptionKey | null; correct: OptionKey };

const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

/** score = correct * mark - incorrect * penalty; percentage = score / total * 100. Unanswered adds 0. */
export function scoreExam(answers: ScoredAnswer[], rules: MarkingRules) {
  let correct = 0;
  let incorrect = 0;
  for (const a of answers) {
    if (a.selected === null) continue;
    if (a.selected === a.correct) correct++;
    else incorrect++;
  }
  const totalMarks = round2(answers.length * rules.correctMark);
  const score = round2(correct * rules.correctMark - incorrect * rules.incorrectPenalty);
  const percentage = totalMarks === 0 ? 0 : round2((score / totalMarks) * 100);
  return {
    correct,
    incorrect,
    unanswered: answers.length - correct - incorrect,
    score,
    totalMarks,
    percentage,
    passed: totalMarks > 0 && percentage >= rules.passPercentage,
  };
}
