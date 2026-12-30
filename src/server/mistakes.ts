import type { Prisma } from "@/generated/prisma/client";
import { startOfDhakaDay } from "@/lib/dates";
import { applyRetry, MASTERY_STREAK } from "@/lib/mastery";
import type { OptionKey } from "@/lib/types";
import { db, type Tx } from "./db";
import { notFound, proRequired } from "./errors";
import { assertNoExamRunning, PAGE_SIZE, publicQuestionSelect, questionWhere, toPublicQuestion, type QuestionFilter } from "./questions";
import { loadSettings } from "./settings";
import { getAccess, lockUser, resolveAccess } from "./subscriptions";

/**
 * Adds missed questions to the vault in one statement. Missing a mastered question sends it back to unmastered.
 */
export async function recordMisses(tx: Tx, userId: string, misses: { questionId: string; reason: "INCORRECT" | "UNANSWERED" }[], at: Date) {
  if (!misses.length) return;
  await tx.$executeRaw`
    INSERT INTO "MistakeVault" ("id", "userId", "questionId", "lastReason", "lastMissedAt", "createdAt", "updatedAt")
    SELECT gen_random_uuid()::text, ${userId}, m."questionId", m."reason"::"MissReason", ${at}, ${at}, ${at}
    FROM unnest(${misses.map((m) => m.questionId)}::text[], ${misses.map((m) => m.reason)}::text[]) AS m("questionId", "reason")
    ON CONFLICT ("userId", "questionId") DO UPDATE SET
      "lastReason" = EXCLUDED."lastReason", "lastMissedAt" = EXCLUDED."lastMissedAt", "updatedAt" = EXCLUDED."updatedAt",
      "timesMissed" = "MistakeVault"."timesMissed" + 1, "consecutiveCorrect" = 0, "masteredAt" = NULL`;
}

const vaultOrder = [{ lastMissedAt: "desc" }, { id: "asc" }] satisfies Prisma.MistakeVaultOrderByWithRelationInput[];

/** Free accounts work with their most recent mistakes only. Null means no restriction. */
async function visibleIds(userId: string, isPro: boolean, client: Tx = db): Promise<string[] | null> {
  if (isPro) return null;
  const { freeVaultVisibleLimit } = await loadSettings(client);
  const rows = await client.mistakeVault.findMany({ where: { userId }, orderBy: vaultOrder, take: freeVaultVisibleLimit, select: { id: true } });
  return rows.map((r) => r.id);
}

export async function getRetryAllowance(userId: string, isPro: boolean, client: Tx = db) {
  const used = await client.mistakeRetry.count({ where: { mistake: { userId }, createdAt: { gte: startOfDhakaDay() } } });
  if (isPro) return { limit: null, used, remaining: null };
  const { freeDailyRetryLimit: limit } = await loadSettings(client);
  return { limit, used, remaining: Math.max(0, limit - used) };
}

export async function listMistakes(userId: string, filter: QuestionFilter & { status: "all" | "unmastered" | "mastered"; page: number }) {
  const { isPro } = await getAccess(userId);
  const ids = await visibleIds(userId, isPro);
  const visible: Prisma.MistakeVaultWhereInput = { userId, ...(ids && { id: { in: ids } }) };
  const where: Prisma.MistakeVaultWhereInput = {
    ...visible, question: questionWhere(filter),
    ...(filter.status === "mastered" && { masteredAt: { not: null } }), ...(filter.status === "unmastered" && { masteredAt: null }),
  };
  const [total, rows, all, mastered, allowance] = await Promise.all([
    db.mistakeVault.count({ where }),
    db.mistakeVault.findMany({
      where, orderBy: vaultOrder, skip: (filter.page - 1) * PAGE_SIZE, take: PAGE_SIZE,
      select: {
        id: true, lastReason: true, timesMissed: true, consecutiveCorrect: true, masteredAt: true, lastMissedAt: true,
        question: { select: publicQuestionSelect }, retries: { orderBy: { createdAt: "desc" }, take: 5, select: { isCorrect: true, createdAt: true } }, _count: { select: { retries: true } },
      },
    }),
    db.mistakeVault.count({ where: { userId } }),
    db.mistakeVault.count({ where: { userId, masteredAt: { not: null } } }),
    getRetryAllowance(userId, isPro),
  ]);
  return {
    total, page: filter.page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
    counts: { all, mastered, unmastered: all - mastered, hidden: ids ? all - ids.length : 0 },
    masteryStreak: MASTERY_STREAK, allowance, isPro,
    items: rows.map((r) => ({
      id: r.id, question: toPublicQuestion(r.question), lastReason: r.lastReason, timesMissed: r.timesMissed, consecutiveCorrect: r.consecutiveCorrect,
      masteredAt: r.masteredAt?.toISOString() ?? null, lastMissedAt: r.lastMissedAt.toISOString(), retryCount: r._count.retries,
      recentRetries: r.retries.map((t) => ({ isCorrect: t.isCorrect, createdAt: t.createdAt.toISOString() })),
    })),
  };
}
export type MistakeItem = Awaited<ReturnType<typeof listMistakes>>["items"][number];

export async function retryMistake(userId: string, mistakeId: string, selectedOption: OptionKey) {
  await assertNoExamRunning(userId);
  return db.$transaction(async (tx) => {
    // Locking the user makes the daily count and the streak safe against double taps.
    await lockUser(tx, userId);
    const mistake = await tx.mistakeVault.findFirst({
      where: { id: mistakeId, userId }, include: { question: { select: { correctOption: true, explanation: true } } },
    });
    if (!mistake) throw notFound("Mistake");
    const { isPro } = await resolveAccess(userId, tx);
    const ids = await visibleIds(userId, isPro, tx);
    if (ids && !ids.includes(mistakeId)) throw proRequired("Free accounts can retry their most recent mistakes only. Upgrade to Pro to open the full vault.");
    const allowance = await getRetryAllowance(userId, isPro, tx);
    if (allowance.remaining === 0) throw proRequired(`You have used today's ${allowance.limit} free retries. Upgrade to Pro for unlimited retries.`);

    const isCorrect = selectedOption === mistake.question.correctOption;
    const next = applyRetry(mistake, isCorrect);
    await tx.mistakeRetry.create({ data: { mistakeId, selectedOption, isCorrect } });
    await tx.mistakeVault.update({ where: { id: mistakeId }, data: next });
    return {
      isCorrect, correctOption: mistake.question.correctOption, explanation: mistake.question.explanation, consecutiveCorrect: next.consecutiveCorrect,
      mastered: next.masteredAt !== null, justMastered: next.masteredAt !== null && mistake.masteredAt === null,
      remaining: allowance.remaining === null ? null : allowance.remaining - 1,
    };
  });
}
