import { describe, expect, it } from "vitest";
import { applyRetry, MASTERY_STREAK } from "@/lib/mastery";
import { scoreExam } from "@/lib/scoring";
import { DEFAULT_SETTINGS } from "@/lib/validation";
import type { OptionKey } from "@/lib/types";

const rules = { correctMark: 1, incorrectPenalty: 0.5, passPercentage: 50 };
const answers = (right: number, wrong: number, blank: number) => [
  ...Array.from({ length: right }, () => ({ selected: "A" as OptionKey, correct: "A" as OptionKey })),
  ...Array.from({ length: wrong }, () => ({ selected: "B" as OptionKey, correct: "A" as OptionKey })),
  ...Array.from({ length: blank }, () => ({ selected: null, correct: "A" as OptionKey })),
];

describe("scoreExam", () => {
  it("applies +1, -0.5 and 0", () => {
    expect(scoreExam(answers(60, 20, 20), rules)).toEqual({ correct: 60, incorrect: 20, unanswered: 20, score: 50, totalMarks: 100, percentage: 50, passed: true });
  });
  it("gives 0 for a blank paper", () => expect(scoreExam(answers(0, 0, 50), rules)).toMatchObject({ score: 0, percentage: 0, unanswered: 50, passed: false }));
  it("can go below zero", () => expect(scoreExam(answers(0, 50, 0), rules)).toMatchObject({ score: -25, percentage: -50 }));
  it("keeps half marks and rounds the percentage", () => expect(scoreExam(answers(2, 1, 0), rules)).toMatchObject({ score: 1.5, percentage: 50 }));
  it("fails just under the pass line", () => expect(scoreExam(answers(49, 0, 51), rules).passed).toBe(false));
  it("uses configured marks without float drift", () => expect(scoreExam(answers(3, 3, 0), { ...rules, incorrectPenalty: 0.33 }).score).toBe(2.01));
  it("handles an empty exam", () => expect(scoreExam([], rules)).toMatchObject({ percentage: 0, passed: false }));
  it("defaults match the assessment brief", () => {
    expect(DEFAULT_SETTINGS).toMatchObject({ fullMockQuestionCount: 100, fullMockDurationMinutes: 60, quickQuestionCount: 50, quickDurationMinutes: 30, correctMark: 1, incorrectPenalty: 0.5 });
  });
});

describe("applyRetry", () => {
  const now = new Date("2026-01-01");
  it("masters after three in a row", () => {
    expect(MASTERY_STREAK).toBe(3);
    let s = { consecutiveCorrect: 0, masteredAt: null as Date | null };
    s = applyRetry(s, true, now); s = applyRetry(s, true, now);
    expect(s.masteredAt).toBeNull();
    expect(applyRetry(s, true, now)).toEqual({ consecutiveCorrect: 3, masteredAt: now });
  });
  it("one wrong answer resets the run and the mastery", () => {
    expect(applyRetry({ consecutiveCorrect: 2, masteredAt: null }, false)).toEqual({ consecutiveCorrect: 0, masteredAt: null });
    expect(applyRetry({ consecutiveCorrect: 3, masteredAt: now }, false)).toEqual({ consecutiveCorrect: 0, masteredAt: null });
  });
});
