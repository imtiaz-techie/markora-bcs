import { breakdown, buildInsights, type AnswerRow } from "@/lib/analytics";
import { MODE_LABEL, type OptionKey } from "@/lib/types";
import { db } from "./db";
import { notFound } from "./errors";
import { closeExpiredExams } from "./exams";
import { publicQuestionSelect, toPublicQuestion } from "./questions";
import { getAccess } from "./subscriptions";

const HISTORY_PAGE = 10;
const answerRowSelect = { selectedOption: true, isCorrect: true, question: { select: { topic: { select: { name: true, subject: { select: { name: true } } } } } } } as const;
type RawRow = { selectedOption: OptionKey | null; isCorrect: boolean | null; question: { topic: { name: string; subject: { name: string } } } };
const toRow = (a: RawRow): AnswerRow => ({ subject: a.question.topic.subject.name, topic: a.question.topic.name, selected: a.selectedOption, isCorrect: a.isCorrect });

export async function listResults(userId: string, page = 1) {
  await closeExpiredExams(userId);
  const where = { exam: { userId } };
  const [total, rows] = await Promise.all([
    db.result.count({ where }),
    db.result.findMany({ where, orderBy: { exam: { submittedAt: "desc" } }, skip: (page - 1) * HISTORY_PAGE, take: HISTORY_PAGE, include: { exam: { select: { mode: true, submittedAt: true, autoSubmitted: true, questionCount: true } } } }),
  ]);
  return {
    total, page, pages: Math.max(1, Math.ceil(total / HISTORY_PAGE)),
    items: rows.map((r) => ({
      id: r.id, mode: r.exam.mode, submittedAt: r.exam.submittedAt!.toISOString(), autoSubmitted: r.exam.autoSubmitted, questionCount: r.exam.questionCount,
      score: Number(r.score), totalMarks: Number(r.totalMarks), percentage: Number(r.percentage), passed: r.passed,
      correct: r.correctCount, incorrect: r.incorrectCount, unanswered: r.unansweredCount, timeTakenSeconds: r.timeTakenSeconds,
    })),
  };
}

/** Free gets the score, subject table and answer review. Topic detail, trend and insights are Pro and are not sent at all. */
export async function getResult(userId: string, resultId: string, options: { asAdmin?: boolean } = {}) {
  const r = await db.result.findFirst({
    where: { id: resultId, ...(!options.asAdmin && { exam: { userId } }) },
    include: {
      exam: {
        include: {
          user: { select: { id: true, fullName: true, email: true } },
          answers: {
            orderBy: { position: "asc" },
            select: { position: true, selectedOption: true, isCorrect: true, markedForReview: true, question: { select: { ...publicQuestionSelect, correctOption: true, explanation: true } } },
          },
        },
      },
    },
  });
  if (!r) throw notFound("Result");
  const isPro = options.asAdmin || (await getAccess(userId)).isPro;
  const rows = r.exam.answers.map(toRow);
  const subjects = breakdown(rows, "subject");
  let pro: { topics: ReturnType<typeof breakdown>; history: { id: string; date: string; percentage: number; mode: string }[]; insights: string[] } | null = null;
  if (isPro) {
    const past = await db.result.findMany({
      where: { exam: { userId: r.exam.userId, submittedAt: { lte: r.exam.submittedAt! } } }, orderBy: { exam: { submittedAt: "desc" } }, take: 12,
      select: { id: true, percentage: true, exam: { select: { submittedAt: true, mode: true } } },
    });
    const history = past.reverse().map((p) => ({ id: p.id, date: p.exam.submittedAt!.toISOString(), percentage: Number(p.percentage), mode: MODE_LABEL[p.exam.mode] }));
    const previous = history.filter((h) => h.id !== r.id).at(-1);
    pro = {
      topics: breakdown(rows, "topic"), history,
      insights: buildInsights(
        {
          correct: r.correctCount, incorrect: r.incorrectCount, unanswered: r.unansweredCount, percentage: Number(r.percentage),
          incorrectPenalty: Number(r.exam.incorrectPenalty), timeTakenSeconds: r.timeTakenSeconds, durationSeconds: r.exam.durationSeconds,
        },
        subjects, previous?.percentage ?? null,
      ),
    };
  }
  return {
    id: r.id, examId: r.examId, mode: r.exam.mode, user: r.exam.user, startedAt: r.exam.startedAt.toISOString(), submittedAt: r.exam.submittedAt!.toISOString(),
    autoSubmitted: r.exam.autoSubmitted, durationSeconds: r.exam.durationSeconds, timeTakenSeconds: r.timeTakenSeconds,
    score: Number(r.score), totalMarks: Number(r.totalMarks), percentage: Number(r.percentage), passed: r.passed, passPercentage: Number(r.exam.passPercentage),
    correctMark: Number(r.exam.correctMark), incorrectPenalty: Number(r.exam.incorrectPenalty),
    correct: r.correctCount, incorrect: r.incorrectCount, unanswered: r.unansweredCount, isPro, subjects, pro,
    answers: r.exam.answers.map((a) => ({
      ...toPublicQuestion(a.question), position: a.position, selectedOption: a.selectedOption, isCorrect: a.isCorrect, markedForReview: a.markedForReview,
      correctOption: a.question.correctOption, explanation: a.question.explanation,
    })),
  };
}
export type ResultDetail = Awaited<ReturnType<typeof getResult>>;

/** Combined performance over the latest exams, used by the analytics page and the AI report. */
export async function getPerformance(userId: string) {
  await closeExpiredExams(userId);
  const recent = await db.result.findMany({
    where: { exam: { userId } }, orderBy: { exam: { submittedAt: "desc" } }, take: 20,
    select: { id: true, examId: true, percentage: true, score: true, correctCount: true, incorrectCount: true, unansweredCount: true, exam: { select: { submittedAt: true, mode: true } } },
  });
  const [examCount, answers] = await Promise.all([
    db.result.count({ where: { exam: { userId } } }),
    db.examAnswer.findMany({ where: { examId: { in: recent.map((r) => r.examId) } }, select: answerRowSelect }),
  ]);
  const rows = answers.map(toRow);
  const history = recent.map((r) => ({ id: r.id, date: r.exam.submittedAt!.toISOString(), percentage: Number(r.percentage), mode: MODE_LABEL[r.exam.mode] })).reverse();
  const sum = (key: "correctCount" | "incorrectCount" | "unansweredCount") => recent.reduce((n, r) => n + r[key], 0);
  return {
    examCount, history, subjects: breakdown(rows, "subject"), topics: breakdown(rows, "topic"),
    totals: { correct: sum("correctCount"), incorrect: sum("incorrectCount"), unanswered: sum("unansweredCount") },
    average: history.length ? Math.round((history.reduce((n, h) => n + h.percentage, 0) / history.length) * 10) / 10 : null,
    best: history.length ? Math.max(...history.map((h) => h.percentage)) : null,
  };
}
export type Performance = Awaited<ReturnType<typeof getPerformance>>;
