import { describe, expect, it } from "vitest";
import { fallbackExplanation, fallbackStrategy, fallbackWeakness } from "@/lib/ai-fallback";
import { breakdown, buildInsights, type AnswerRow } from "@/lib/analytics";
import { formatClock, startOfDhakaDay, startOfDhakaMonth } from "@/lib/dates";

const row = (subject: string, topic: string, isCorrect: boolean | null): AnswerRow => ({ subject, topic, selected: isCorrect === null ? null : "A", isCorrect });
const rows = [row("Math", "Algebra", true), row("Math", "Algebra", false), row("Math", "Geometry", null), row("Science", "Physics", true)];

describe("breakdown", () => {
  it("counts per subject, weakest first", () => {
    expect(breakdown(rows, "subject").map((s) => [s.name, s.correct, s.incorrect, s.unanswered, s.accuracy])).toEqual([["Math", 1, 1, 1, 33], ["Science", 1, 0, 0, 100]]);
  });
  it("keeps same-named topics of different subjects apart", () => expect(breakdown([row("A", "Basics", true), row("B", "Basics", false)], "topic")).toHaveLength(2));
});

it("insights quote only real numbers", () => {
  const out = buildInsights({ correct: 2, incorrect: 1, unanswered: 1, percentage: 37.5, incorrectPenalty: 0.5, timeTakenSeconds: 60, durationSeconds: 1800 }, breakdown(rows, "subject"), 30);
  expect(out.join(" ")).toContain("cost you 0.5 marks");
  expect(out.join(" ")).toContain("7.5 percentage points higher");
});

describe("AI fallback", () => {
  const stats = { examCount: 1, average: 40, history: [{ percentage: 40 }], subjects: breakdown(rows, "subject"), topics: breakdown(rows, "topic"), totals: { correct: 2, incorrect: 1, unanswered: 1 } };
  it("names the user's weakest topic in both languages", () => {
    expect(fallbackWeakness(stats, "EN").headline).toContain("Geometry");
    expect(fallbackWeakness(stats, "BN").headline).toMatch(/[\u0980-\u09FF].*/);
    expect(fallbackStrategy(stats, "EN").plan[0].focus).toContain("Geometry");
  });
  it("explains with the stored explanation", () => {
    const e = fallbackExplanation({ text: "Q?", topic: "T", options: { A: "a", B: "b", C: "c", D: "d" }, correctOption: "B", explanation: "Because b." }, "EN");
    expect(e).toMatchObject({ correctAnswer: "B. b", why: "Because b." });
  });
});

describe("Bangladesh time", () => {
  it("starts the day at 18:00 UTC", () => {
    expect(startOfDhakaDay(new Date("2026-03-01T17:59:59Z")).toISOString()).toBe("2026-02-28T18:00:00.000Z");
    expect(startOfDhakaDay(new Date("2026-03-01T18:00:00Z")).toISOString()).toBe("2026-03-01T18:00:00.000Z");
    expect(startOfDhakaMonth(new Date("2026-02-28T18:30:00Z")).toISOString()).toBe("2026-02-28T18:00:00.000Z");
  });
  it("formats the clock", () => { expect(formatClock(3600)).toBe("1:00:00"); expect(formatClock(61)).toBe("01:01"); expect(formatClock(-5)).toBe("00:00"); });
});
