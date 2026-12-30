export const OPTION_KEYS = ["A", "B", "C", "D"] as const;
export type OptionKey = (typeof OPTION_KEYS)[number];
export type Lang = "BN" | "EN";
export type ExamModeKey = "FULL_MOCK" | "QUICK_COMMUTE";

export const MODE_LABEL: Record<ExamModeKey, string> = {
  FULL_MOCK: "Full Mock Exam",
  QUICK_COMMUTE: "Quick Commute Run",
};

/** A question as sent to a browser before it is answered. It must never carry the answer. */
export type PublicQuestion = {
  id: string;
  subject: string;
  topic: string;
  text: string;
  options: Record<OptionKey, string>;
};

export type Breakdown = {
  name: string;
  subject: string;
  total: number;
  correct: number;
  incorrect: number;
  unanswered: number;
  /** Correct answers as a percentage of all questions, 0-100. */
  accuracy: number;
};
