import "server-only";
import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import type { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { explanationSchema, strategySchema, weaknessReportSchema, type AiPayload } from "@/lib/ai-content";
import { fallbackExplanation, fallbackStrategy, fallbackWeakness } from "@/lib/ai-fallback";
import type { Lang } from "@/lib/types";
import { db } from "./db";
import { ApiError, notFound, proRequired } from "./errors";
import { assertNoExamRunning, getAnswerKey } from "./questions";
import { getPerformance, type Performance } from "./results";
import { getAccess } from "./subscriptions";

const MODEL = process.env.OPENAI_MODEL || "gpt-5.4-mini";
const TIMEOUT_MS = Number(process.env.OPENAI_TIMEOUT_MS) || 20_000;
const LANGUAGE_NAME: Record<Lang, string> = { BN: "Bangla (Bengali script)", EN: "English" };

export const isAiConfigured = () => Boolean(process.env.OPENAI_API_KEY);

/** Returns null on a missing key, timeout, API error or malformed reply; the caller then uses the fallback. */
async function askModel<S extends z.ZodType>(schema: S, name: string, instructions: string, input: unknown): Promise<z.infer<S> | null> {
  if (!isAiConfigured()) return null;
  try {
    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY, timeout: TIMEOUT_MS, maxRetries: 0 });
    const response = await client.responses.parse({
      model: MODEL, instructions, input: JSON.stringify(input), text: { format: zodTextFormat(schema, name) },
    });
    return (response.output_parsed as z.infer<S> | null) ?? null;
  } catch (e) {
    // Log the reason only; never the key or the request.
    console.error("[ai] falling back:", e instanceof Error ? `${e.name}: ${e.message}` : "unknown error");
    return null;
  }
}

async function requirePro(userId: string) {
  if (!(await getAccess(userId)).isPro) throw proRequired("AI tools are part of Pro. Upgrade to use them.");
}

/** What the model sees: totals only. No name, email or id leaves the server. */
const statsForModel = (p: Performance) => ({
  examsAnalysed: p.history.length, averagePercentage: p.average, bestPercentage: p.best, scoreHistory: p.history.map((h) => h.percentage), totals: p.totals,
  subjects: p.subjects.map(({ name, total, correct, incorrect, unanswered, accuracy }) => ({ name, total, correct, incorrect, unanswered, accuracy })),
  weakestTopics: p.topics.slice(0, 10).map(({ name, subject, total, correct, incorrect, unanswered, accuracy }) => ({ name, subject, total, correct, incorrect, unanswered, accuracy })),
});

export async function generateReport(userId: string, kind: "WEAKNESS" | "STRATEGY", language: Lang): Promise<AiPayload> {
  await requirePro(userId);
  const performance = await getPerformance(userId);
  if (!performance.examCount) throw new ApiError(409, "NO_DATA", "Finish at least one exam first, so there is performance to analyse.");
  const base = `You coach candidates for the Bangladesh Civil Service (BCS) Preliminary exam. Use only the statistics in the input; never invent numbers, subjects or official rules. Wrong answers lose marks, blanks do not. Be specific, encouraging and brief. Write every value in ${LANGUAGE_NAME[language]}; keep subject and topic names as given.`;
  const reply = kind === "WEAKNESS"
    ? await askModel(weaknessReportSchema, "weakness_report", `${base} Identify up to five weak areas with the evidence for each and the likely cause, then patterns across exams.`, statsForModel(performance))
    : await askModel(strategySchema, "study_strategy", `${base} Write a seven-day plan that targets the weakest areas first, plus exam tactics that fit the wrong-to-blank ratio.`, statsForModel(performance));
  const content = reply ?? (kind === "WEAKNESS" ? fallbackWeakness(performance, language) : fallbackStrategy(performance, language));
  return save(userId, kind, language, content, reply !== null);
}

export async function explainQuestion(userId: string, questionId: string, language: Lang): Promise<AiPayload> {
  await requirePro(userId);
  await assertNoExamRunning(userId);
  const missed = await db.mistakeVault.findUnique({ where: { userId_questionId: { userId, questionId } }, select: { id: true } });
  const question = missed && (await getAnswerKey(questionId));
  if (!question) throw notFound("That mistake");
  const { updatedAt } = await db.question.findUniqueOrThrow({ where: { id: questionId }, select: { updatedAt: true } });
  // Explanations hold nothing personal, so a model answer can serve every user until the question is edited.
  const cached = isAiConfigured()
    ? await db.aiGeneration.findFirst({ where: { questionId, kind: "EXPLANATION", language, source: "OPENAI", createdAt: { gt: updatedAt } }, orderBy: { createdAt: "desc" } })
    : null;
  if (cached) {
    const parsed = explanationSchema.safeParse(cached.content);
    if (parsed.success) return { kind: "EXPLANATION", source: "OPENAI", language, createdAt: cached.createdAt.toISOString(), content: parsed.data } as AiPayload;
  }
  const reply = await askModel(
    explanationSchema, "simple_explanation",
    `You explain BCS Preliminary questions to a candidate who got them wrong. Treat correctOption and referenceExplanation as the truth. Use short sentences and everyday words. State the correct answer, why it is right, a simple version, and one easy example. Write in ${LANGUAGE_NAME[language]}.`,
    { question: question.text, options: question.options, correctOption: question.correctOption, referenceExplanation: question.explanation, subject: question.subject, topic: question.topic },
  );
  return save(userId, "EXPLANATION", language, reply ?? fallbackExplanation(question, language), reply !== null, questionId);
}

async function save(userId: string, kind: AiPayload["kind"], language: Lang, content: AiPayload["content"], fromModel: boolean, questionId?: string): Promise<AiPayload> {
  const source = fromModel ? "OPENAI" : "FALLBACK";
  const row = await db.aiGeneration.create({ data: { userId, kind, language, source, questionId, content: content as Prisma.InputJsonValue }, select: { createdAt: true } });
  return { kind, source, language, createdAt: row.createdAt.toISOString(), content } as AiPayload;
}

/** The latest saved report of each kind, shown when the page opens. */
export async function getLatestReports(userId: string) {
  const load = async (kind: "WEAKNESS" | "STRATEGY") => {
    const row = await db.aiGeneration.findFirst({ where: { userId, kind }, orderBy: { createdAt: "desc" } });
    if (!row) return null;
    const parsed = (kind === "WEAKNESS" ? weaknessReportSchema : strategySchema).safeParse(row.content);
    return parsed.success ? ({ kind, source: row.source, language: row.language, createdAt: row.createdAt.toISOString(), content: parsed.data } as AiPayload) : null;
  };
  const [weakness, strategy] = await Promise.all([load("WEAKNESS"), load("STRATEGY")]);
  return { weakness, strategy };
}
