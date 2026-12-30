import { startOfDhakaDay } from "@/lib/dates";
import type { OptionKey } from "@/lib/types";
import { db, type Tx } from "./db";
import { notFound, proRequired } from "./errors";
import { recordMisses } from "./mistakes";
import { assertNoExamRunning } from "./questions";
import { loadSettings } from "./settings";
import { lockUser, resolveAccess } from "./subscriptions";

export async function getPracticeAllowance(userId: string, isPro: boolean, client: Tx = db) {
  const used = await client.practiceAttempt.count({ where: { userId, createdAt: { gte: startOfDhakaDay() } } });
  if (isPro) return { limit: null, used, remaining: null };
  const { freeDailyPracticeLimit: limit } = await loadSettings(client);
  return { limit, used, remaining: Math.max(0, limit - used) };
}

export async function answerPractice(userId: string, questionId: string, selectedOption: OptionKey) {
  await assertNoExamRunning(userId);
  return db.$transaction(async (tx) => {
    await lockUser(tx, userId);
    const { isPro } = await resolveAccess(userId, tx);
    const allowance = await getPracticeAllowance(userId, isPro, tx);
    if (allowance.remaining === 0) throw proRequired(`You have used today's ${allowance.limit} free practice questions. Upgrade to Pro for unlimited practice.`);
    const question = await tx.question.findFirst({ where: { id: questionId, isActive: true }, select: { correctOption: true, explanation: true } });
    if (!question) throw notFound("Question");
    const isCorrect = selectedOption === question.correctOption;
    await tx.practiceAttempt.create({ data: { userId, questionId, selectedOption, isCorrect } });
    if (!isCorrect) await recordMisses(tx, userId, [{ questionId, reason: "INCORRECT" }], new Date());
    return { isCorrect, ...question, remaining: allowance.remaining === null ? null : allowance.remaining - 1 };
  });
}

/** Practice answers given so far, for the overview. */
export const countPractised = (userId: string) => db.practiceAttempt.count({ where: { userId } });
