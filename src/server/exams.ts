import { startOfDhakaDay, startOfDhakaMonth } from "@/lib/dates";
import { scoreExam } from "@/lib/scoring";
import type { ExamModeKey, OptionKey, PublicQuestion } from "@/lib/types";
import { db, type Tx } from "./db";
import { ApiError, notFound, proRequired } from "./errors";
import { recordMisses } from "./mistakes";
import { publicQuestionSelect, toPublicQuestion } from "./questions";
import { loadSettings } from "./settings";
import { lockUser, resolveAccess } from "./subscriptions";

type LockedExam = { id: string; userId: string; status: "IN_PROGRESS" | "SUBMITTED"; startedAt: Date; expiresAt: Date };

/** Saving, submitting and expiring all take this row lock, so they can never interleave. */
async function lockExam(tx: Tx, examId: string, userId: string): Promise<LockedExam> {
  await tx.$queryRaw`SELECT 1 AS ok FROM "Exam" WHERE "id" = ${examId} AND "userId" = ${userId} FOR UPDATE`;
  const exam = await tx.exam.findFirst({ where: { id: examId, userId }, select: { id: true, userId: true, status: true, startedAt: true, expiresAt: true } });
  if (!exam) throw notFound("Exam");
  return exam;
}

/** Scores and closes an exam. The caller must hold the row lock and have checked it is IN_PROGRESS. */
async function finalise(tx: Tx, exam: LockedExam, now: Date) {
  const expired = now >= exam.expiresAt;
  const submittedAt = expired ? exam.expiresAt : now;
  const [rules, answers] = await Promise.all([
    tx.exam.findUniqueOrThrow({ where: { id: exam.id }, select: { correctMark: true, incorrectPenalty: true, passPercentage: true } }),
    tx.examAnswer.findMany({ where: { examId: exam.id }, select: { questionId: true, selectedOption: true, question: { select: { correctOption: true } } } }),
  ]);
  const scored = scoreExam(
    answers.map((a) => ({ selected: a.selectedOption, correct: a.question.correctOption })),
    { correctMark: Number(rules.correctMark), incorrectPenalty: Number(rules.incorrectPenalty), passPercentage: Number(rules.passPercentage) },
  );
  await tx.$executeRaw`
    UPDATE "ExamAnswer" a SET "isCorrect" = (a."selectedOption" = q."correctOption")
    FROM "Question" q WHERE a."questionId" = q."id" AND a."examId" = ${exam.id} AND a."selectedOption" IS NOT NULL`;
  await tx.exam.update({ where: { id: exam.id }, data: { status: "SUBMITTED", submittedAt, autoSubmitted: expired } });
  const result = await tx.result.create({
    data: {
      examId: exam.id, score: scored.score, totalMarks: scored.totalMarks, percentage: scored.percentage, passed: scored.passed,
      correctCount: scored.correct, incorrectCount: scored.incorrect, unansweredCount: scored.unanswered,
      timeTakenSeconds: Math.round((submittedAt.getTime() - exam.startedAt.getTime()) / 1000),
    },
    select: { id: true },
  });
  await recordMisses(
    tx, exam.userId,
    answers.filter((a) => a.selectedOption !== a.question.correctOption)
      .map((a) => ({ questionId: a.questionId, reason: a.selectedOption === null ? ("UNANSWERED" as const) : ("INCORRECT" as const) })),
    submittedAt,
  );
  return result;
}

/**
 * Closes exams whose time ran out while nobody was looking. Called wherever exam state is read,
 * so expiry never depends on an open browser tab or a cron job.
 */
export async function closeExpiredExams(userId?: string) {
  const expired = await db.exam.findMany({
    where: { ...(userId && { userId }), status: "IN_PROGRESS", expiresAt: { lte: new Date() } }, select: { id: true, userId: true }, take: 100,
  });
  for (const e of expired) await submitExam(e.userId, e.id);
}

const shuffle = <T,>(items: T[]): T[] => {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/** Random questions spread evenly over subjects. Returns fewer than `count` when the bank is smaller; never repeats. */
async function pickQuestions(tx: Tx, count: number): Promise<string[]> {
  const pool = await tx.question.findMany({ where: { isActive: true }, select: { id: true, topic: { select: { subjectId: true } } } });
  const bySubject = new Map<string, string[]>();
  for (const q of shuffle(pool)) {
    const list = bySubject.get(q.topic.subjectId);
    if (list) list.push(q.id);
    else bySubject.set(q.topic.subjectId, [q.id]);
  }
  const groups = shuffle([...bySubject.values()]);
  const picked: string[] = [];
  for (let round = 0; picked.length < Math.min(count, pool.length); round++) {
    for (const g of groups) if (g[round] && picked.length < count) picked.push(g[round]);
  }
  return shuffle(picked);
}

export type ExamAllowance = { limit: number | null; used: number; remaining: number | null; period: "day" | "month" };
export async function getExamAllowance(userId: string, mode: ExamModeKey, isPro: boolean, client: Tx = db): Promise<ExamAllowance> {
  const s = await loadSettings(client);
  const period = mode === "FULL_MOCK" ? "month" : "day";
  const since = period === "month" ? startOfDhakaMonth() : startOfDhakaDay();
  const used = await client.exam.count({ where: { userId, mode, startedAt: { gte: since } } });
  if (isPro) return { limit: null, used, remaining: null, period };
  const limit = mode === "FULL_MOCK" ? s.freeMonthlyMockLimit : s.freeDailyCommuteLimit;
  return { limit, used, remaining: Math.max(0, limit - used), period };
}

export async function startExam(userId: string, mode: ExamModeKey) {
  await closeExpiredExams(userId);
  const s = await loadSettings(db);
  return db.$transaction(async (tx) => {
    await lockUser(tx, userId);
    const running = await tx.exam.findFirst({ where: { userId, status: "IN_PROGRESS" }, select: { id: true, mode: true } });
    if (running) {
      if (running.mode === mode) return { examId: running.id, resumed: true };
      throw new ApiError(409, "EXAM_IN_PROGRESS", "You already have an exam running. Submit it before starting another.");
    }
    const access = await resolveAccess(userId, tx);
    const allowance = await getExamAllowance(userId, mode, access.isPro, tx);
    if (allowance.remaining === 0) {
      throw proRequired(
        mode === "FULL_MOCK"
          ? `Free accounts include ${allowance.limit} full mock per month. Upgrade to Pro for unlimited mocks.`
          : `Free accounts include ${allowance.limit} commute run per day. Upgrade to Pro for unlimited runs.`,
      );
    }
    const full = mode === "FULL_MOCK";
    const questionIds = await pickQuestions(tx, full ? s.fullMockQuestionCount : s.quickQuestionCount);
    if (!questionIds.length) throw new ApiError(409, "EMPTY_BANK", "The question bank is empty. Ask an administrator to import questions.");
    const startedAt = new Date();
    const durationSeconds = (full ? s.fullMockDurationMinutes : s.quickDurationMinutes) * 60;
    const exam = await tx.exam.create({
      data: {
        userId, mode, questionCount: questionIds.length, durationSeconds, startedAt, expiresAt: new Date(startedAt.getTime() + durationSeconds * 1000),
        correctMark: s.correctMark, incorrectPenalty: s.incorrectPenalty, passPercentage: s.passPercentage,
        answers: { createMany: { data: questionIds.map((questionId, i) => ({ questionId, position: i + 1 })) } },
      },
      select: { id: true },
    });
    return { examId: exam.id, resumed: false };
  }, { timeout: 20_000 });
}

export type ExamSession = {
  id: string; mode: ExamModeKey; status: "IN_PROGRESS" | "SUBMITTED"; startedAt: string; expiresAt: string; submittedAt: string | null;
  /** The browser measures the countdown against this, not its own clock. */
  serverNow: string; remainingSeconds: number; durationSeconds: number;
  correctMark: number; incorrectPenalty: number; totalMarks: number;
  questions: (PublicQuestion & { position: number; selectedOption: OptionKey | null; markedForReview: boolean })[];
};

export async function getExamSession(userId: string, examId: string): Promise<ExamSession> {
  await closeExpiredExams(userId);
  const exam = await db.exam.findFirst({
    where: { id: examId, userId },
    include: { answers: { orderBy: { position: "asc" }, select: { position: true, selectedOption: true, markedForReview: true, question: { select: publicQuestionSelect } } } },
  });
  if (!exam) throw notFound("Exam");
  const now = new Date();
  return {
    id: exam.id, mode: exam.mode, status: exam.status, startedAt: exam.startedAt.toISOString(), expiresAt: exam.expiresAt.toISOString(),
    submittedAt: exam.submittedAt?.toISOString() ?? null, serverNow: now.toISOString(), durationSeconds: exam.durationSeconds,
    remainingSeconds: exam.status === "SUBMITTED" ? 0 : Math.max(0, Math.floor((exam.expiresAt.getTime() - now.getTime()) / 1000)),
    correctMark: Number(exam.correctMark), incorrectPenalty: Number(exam.incorrectPenalty), totalMarks: exam.questionCount * Number(exam.correctMark),
    questions: exam.answers.map((a) => ({ ...toPublicQuestion(a.question), position: a.position, selectedOption: a.selectedOption, markedForReview: a.markedForReview })),
  };
}

export async function saveAnswer(userId: string, examId: string, input: { questionId: string; selectedOption?: OptionKey | null; markedForReview?: boolean }) {
  const outcome = await db.$transaction(async (tx) => {
    const exam = await lockExam(tx, examId, userId);
    if (exam.status === "SUBMITTED") return "closed" as const;
    // Read the clock after the lock: a request that queued past the deadline is late.
    const now = new Date();
    if (now >= exam.expiresAt) { await finalise(tx, exam, now); return "expired" as const; }
    const { count } = await tx.examAnswer.updateMany({
      where: { examId, questionId: input.questionId },
      data: {
        ...(input.selectedOption !== undefined && { selectedOption: input.selectedOption, answeredAt: input.selectedOption ? now : null }),
        ...(input.markedForReview !== undefined && { markedForReview: input.markedForReview }),
      },
    });
    if (!count) throw notFound("Question");
    return "saved" as const;
  });
  if (outcome === "closed") throw new ApiError(409, "EXAM_SUBMITTED", "This exam is already submitted. Answers can no longer change.");
  if (outcome === "expired") throw new ApiError(409, "EXAM_EXPIRED", "Time is up. Your saved answers were submitted.");
  return { saved: true };
}

/** Safe to call twice: the second call returns the first result instead of scoring again. */
export async function submitExam(userId: string, examId: string) {
  return db.$transaction(async (tx) => {
    const exam = await lockExam(tx, examId, userId);
    if (exam.status === "SUBMITTED") {
      const result = await tx.result.findUniqueOrThrow({ where: { examId }, select: { id: true } });
      return { resultId: result.id, alreadySubmitted: true };
    }
    const result = await finalise(tx, exam, new Date());
    return { resultId: result.id, alreadySubmitted: false };
  }, { timeout: 20_000 });
}

export const getRunningExam = (userId: string) =>
  db.exam.findFirst({ where: { userId, status: "IN_PROGRESS", expiresAt: { gt: new Date() } }, select: { id: true, mode: true, expiresAt: true, questionCount: true } });

