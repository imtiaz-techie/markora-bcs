import { z } from "zod";
import { OPTION_KEYS } from "./types";

const id = z.string().min(1).max(64);
const password = z
  .string()
  .min(8, "Use at least 8 characters")
  // bcrypt ignores everything after 72 bytes, so longer input would give false security.
  .refine((p) => new TextEncoder().encode(p).length <= 72, "Use at most 72 bytes")
  .refine((p) => /\p{L}/u.test(p) && /\d/.test(p), "Include a letter and a number");
const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address").max(254));
const fullName = z.string().trim().min(2, "Enter your full name").max(80);
const targetBatch = z.string().trim().regex(/^\d{2,3}(st|nd|rd|th)$/, "Choose a batch such as 50th");

export const registerSchema = z.object({ fullName, email, password, targetBatch });
export const loginSchema = z.object({ email, password: z.string().min(1, "Enter your password").max(200) });
export const profileSchema = z.object({ fullName, targetBatch });
export const preferencesSchema = z.object({ preferredLanguage: z.enum(["BN", "EN"]) });
export const passwordChangeSchema = z.object({ currentPassword: z.string().min(1).max(200), newPassword: password });

export const optionSchema = z.enum(OPTION_KEYS);
export const answerSchema = z
  .object({ questionId: id, selectedOption: optionSchema.nullable().optional(), markedForReview: z.boolean().optional() })
  .refine((v) => v.selectedOption !== undefined || v.markedForReview !== undefined, "Nothing to save");
export const retrySchema = z.object({ selectedOption: optionSchema });
export const startExamSchema = z.object({ mode: z.enum(["FULL_MOCK", "QUICK_COMMUTE"]) });
export const checkoutSchema = z.object({ plan: z.literal("PRO"), confirm: z.literal(true, "Confirm the simulated purchase") });

export const languageSchema = z.object({ language: z.enum(["BN", "EN"]).optional() });
export const weaknessSchema = languageSchema.extend({ kind: z.enum(["WEAKNESS", "STRATEGY"]).default("WEAKNESS") });
export const explainSchema = languageSchema.extend({ questionId: id });

const page = z.coerce.number().int().min(1).max(10_000).catch(1);
const optionalText = z.string().trim().max(120).optional().transform((v) => v || undefined);
export const questionQuerySchema = z.object({ subjectId: optionalText, topicId: optionalText, q: optionalText, page });
export const mistakeQuerySchema = z.object({
  subjectId: optionalText, topicId: optionalText, q: optionalText, status: z.enum(["all", "unmastered", "mastered"]).catch("unmastered"), page,
});

// Admin
export const adminQuestionSchema = z
  .object({
    topicId: id,
    text: z.string().trim().min(3, "Enter the question").max(2000),
    optionA: z.string().trim().min(1, "Required").max(500),
    optionB: z.string().trim().min(1, "Required").max(500),
    optionC: z.string().trim().min(1, "Required").max(500),
    optionD: z.string().trim().min(1, "Required").max(500),
    correctOption: optionSchema,
    explanation: z.string().trim().max(4000).default(""),
    isActive: z.boolean().default(true),
  })
  .refine((q) => new Set([q.optionA, q.optionB, q.optionC, q.optionD].map((o) => o.toLowerCase())).size === 4, {
    message: "All four options must be different", path: ["optionD"],
  });
/** Table sorting. Unknown values fall back to the default order. */
const sorting = <const T extends readonly [string, ...string[]]>(keys: T) => ({ sort: z.enum(keys).optional().catch(undefined), dir: z.enum(["asc", "desc"]).optional().catch(undefined) });
export const adminQuestionQuerySchema = questionQuerySchema.extend({ status: z.enum(["active", "archived", "all"]).catch("active"), ...sorting(["question", "subject"]) });
export const adminSubjectSchema = z.object({ name: z.string().trim().min(2, "Enter a name").max(120) });
export const adminTopicSchema = adminSubjectSchema.extend({ subjectId: id });
export const adminUserQuerySchema = z.object({ q: optionalText, plan: z.enum(["all", "FREE", "PRO"]).catch("all"), page, ...sorting(["name", "exams", "joined"]) });
export const adminExamQuerySchema = z.object({
  q: optionalText, status: z.enum(["all", "IN_PROGRESS", "SUBMITTED"]).catch("all"), mode: z.enum(["all", "FULL_MOCK", "QUICK_COMMUTE"]).catch("all"), page, ...sorting(["candidate", "started", "score"]),
});
export const adminSubscriptionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("grant"), days: z.number().int().min(1).max(3650) }),
  z.object({ action: z.literal("cancel") }),
]);

export const settingsSchema = z.object({
  fullMockQuestionCount: z.number().int().min(1).max(200),
  fullMockDurationMinutes: z.number().int().min(1).max(300),
  quickQuestionCount: z.number().int().min(1).max(200),
  quickDurationMinutes: z.number().int().min(1).max(300),
  correctMark: z.number().min(0.25).max(10).multipleOf(0.01),
  incorrectPenalty: z.number().min(0).max(10).multipleOf(0.01),
  passPercentage: z.number().min(0).max(100).multipleOf(0.01),
  freeDailyPracticeLimit: z.number().int().min(0).max(1000),
  freeMonthlyMockLimit: z.number().int().min(0).max(100),
  freeDailyCommuteLimit: z.number().int().min(0).max(100),
  freeDailyRetryLimit: z.number().int().min(0).max(1000),
  freeVaultVisibleLimit: z.number().int().min(0).max(1000),
  proDurationDays: z.number().int().min(1).max(3650),
  proPriceBdt: z.number().int().min(0).max(100_000),
});
export type PlatformSettings = z.infer<typeof settingsSchema>;

export const DEFAULT_SETTINGS: PlatformSettings = {
  fullMockQuestionCount: 100,
  fullMockDurationMinutes: 60,
  quickQuestionCount: 50,
  quickDurationMinutes: 30,
  correctMark: 1,
  incorrectPenalty: 0.5,
  passPercentage: 50,
  freeDailyPracticeLimit: 20,
  freeMonthlyMockLimit: 1,
  freeDailyCommuteLimit: 1,
  freeDailyRetryLimit: 5,
  freeVaultVisibleLimit: 10,
  proDurationDays: 30,
  proPriceBdt: 299,
};
