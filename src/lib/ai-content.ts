import { z } from "zod";
import type { Lang } from "./types";

export const weaknessReportSchema = z.object({
  headline: z.string(),
  weakAreas: z.array(z.object({ area: z.string(), evidence: z.string(), advice: z.string() })),
  patterns: z.array(z.string()),
});
export const strategySchema = z.object({
  headline: z.string(),
  plan: z.array(z.object({ day: z.string(), focus: z.string(), task: z.string() })),
  examTactics: z.array(z.string()),
});
export const explanationSchema = z.object({ correctAnswer: z.string(), why: z.string(), simply: z.string(), example: z.string() });

export type WeaknessReport = z.infer<typeof weaknessReportSchema>;
export type StudyStrategy = z.infer<typeof strategySchema>;
export type SimpleExplanation = z.infer<typeof explanationSchema>;

type Meta = { source: "OPENAI" | "FALLBACK"; language: Lang; createdAt: string };
export type AiPayload = Meta &
  ({ kind: "WEAKNESS"; content: WeaknessReport } | { kind: "STRATEGY"; content: StudyStrategy } | { kind: "EXPLANATION"; content: SimpleExplanation });
