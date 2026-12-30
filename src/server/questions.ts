import { createHash } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import { normaliseText, type ImportRow } from "@/lib/question-import";
import type { OptionKey, PublicQuestion } from "@/lib/types";
import { db } from "./db";
import { ApiError } from "./errors";

export const PAGE_SIZE = 12;
export const contentHash = (text: string) => createHash("sha256").update(normaliseText(text)).digest("hex");

/**
 * What a browser may see before answering. The answer and explanation are never selected,
 * so they cannot leak through a forgotten field.
 */
export const publicQuestionSelect = {
  id: true, text: true, optionA: true, optionB: true, optionC: true, optionD: true,
  topic: { select: { name: true, subject: { select: { name: true } } } },
} satisfies Prisma.QuestionSelect;
type PublicRow = Prisma.QuestionGetPayload<{ select: typeof publicQuestionSelect }>;

export const toPublicQuestion = (q: PublicRow): PublicQuestion => ({
  id: q.id, subject: q.topic.subject.name, topic: q.topic.name, text: q.text,
  options: { A: q.optionA, B: q.optionB, C: q.optionC, D: q.optionD },
});

export type QuestionFilter = { subjectId?: string; topicId?: string; q?: string };
export function questionWhere(f: QuestionFilter): Prisma.QuestionWhereInput {
  return {
    ...(f.topicId && { topicId: f.topicId }),
    ...(f.subjectId && { topic: { subjectId: f.subjectId } }),
    ...(f.q && {
      OR: [
        { text: { contains: f.q.normalize("NFC"), mode: "insensitive" } },
        { topic: { name: { contains: f.q.normalize("NFC"), mode: "insensitive" } } },
      ],
    }),
  };
}

export async function listPublicQuestions(filter: QuestionFilter & { page: number }) {
  const where = { ...questionWhere(filter), isActive: true };
  const [total, rows] = await Promise.all([
    db.question.count({ where }),
    db.question.findMany({ where, select: publicQuestionSelect, orderBy: [{ createdAt: "asc" }, { id: "asc" }], skip: (filter.page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
  ]);
  return { total, page: filter.page, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)), items: rows.map(toPublicQuestion) };
}

export async function getPublicQuestion(id: string) {
  const q = await db.question.findFirst({ where: { id, isActive: true }, select: publicQuestionSelect });
  return q && toPublicQuestion(q);
}

/** Subjects and topics for filter menus. */
export const getTaxonomy = () =>
  db.subject.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, topics: { orderBy: { name: "asc" }, select: { id: true, name: true } } } });
export type Taxonomy = Awaited<ReturnType<typeof getTaxonomy>>;

/** While an exam is running, anything that reveals answers is closed, or it would be an answer key. */
export async function assertNoExamRunning(userId: string) {
  const running = await db.exam.findFirst({ where: { userId, status: "IN_PROGRESS", expiresAt: { gt: new Date() } }, select: { id: true } });
  if (running) throw new ApiError(409, "EXAM_IN_PROGRESS", "Finish your running exam first. Answers stay hidden until you submit it.");
}

export type ImportReport = { created: number; updated: number; archived: number; skipped: { id: string; message: string }[] };

/** All-or-nothing and safe to re-run: rows are matched by CSV id, then by question text. */
export async function importQuestions(rows: ImportRow[], options: { archiveMissing?: boolean } = {}): Promise<ImportReport> {
  return db.$transaction(async (tx) => {
    const report: ImportReport = { created: 0, updated: 0, archived: 0, skipped: [] };
    const topics = new Map<string, string>();
    const keptIds: string[] = [];
    for (const row of rows) {
      const topicKey = `${row.subject}\u0000${row.topic}`;
      let topicId = topics.get(topicKey);
      if (!topicId) {
        const subject = await tx.subject.upsert({ where: { name: row.subject }, create: { name: row.subject }, update: {} });
        const topic = await tx.topic.upsert({
          where: { subjectId_name: { subjectId: subject.id, name: row.topic } }, create: { subjectId: subject.id, name: row.topic }, update: {},
        });
        topicId = topic.id;
        topics.set(topicKey, topicId);
      }
      const hash = contentHash(row.text);
      const data = {
        externalId: row.externalId, topicId, text: row.text, contentHash: hash, explanation: row.explanation, correctOption: row.correctOption,
        optionA: row.options.A, optionB: row.options.B, optionC: row.options.C, optionD: row.options.D, isActive: true,
      };
      const [byId, byText] = await Promise.all([
        tx.question.findUnique({ where: { externalId: row.externalId }, select: { id: true } }),
        tx.question.findUnique({ where: { contentHash: hash }, select: { id: true, externalId: true } }),
      ]);
      if (byText && byText.id !== byId?.id) {
        if (byId) { report.skipped.push({ id: row.externalId, message: "Same text as another question" }); keptIds.push(byId.id, byText.id); continue; }
        // Same question under a new id: the newest file wins, and history stays attached.
        await tx.question.update({ where: { id: byText.id }, data });
        keptIds.push(byText.id);
        report.updated++;
      } else if (byId) {
        await tx.question.update({ where: { id: byId.id }, data });
        keptIds.push(byId.id);
        report.updated++;
      } else {
        keptIds.push((await tx.question.create({ data, select: { id: true } })).id);
        report.created++;
      }
    }
    if (options.archiveMissing) {
      const { count } = await tx.question.updateMany({ where: { externalId: { not: null }, isActive: true, id: { notIn: keptIds } }, data: { isActive: false } });
      report.archived = count;
    }
    return report;
  }, { timeout: 120_000 });
}

/** Everything about one question, answer included. Only for use after answering, or by admins. */
export async function getAnswerKey(id: string) {
  const q = await db.question.findUnique({ where: { id }, select: { ...publicQuestionSelect, correctOption: true, explanation: true } });
  return q && { ...toPublicQuestion(q), correctOption: q.correctOption as OptionKey, explanation: q.explanation };
}
