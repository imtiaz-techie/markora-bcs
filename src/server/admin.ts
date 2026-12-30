import type { Prisma } from "@/generated/prisma/client";
import { startOfDhakaDay } from "@/lib/dates";
import type { OptionKey } from "@/lib/types";
import { safeUserSelect } from "./auth";
import { db } from "./db";
import { ApiError, notFound } from "./errors";
import { closeExpiredExams } from "./exams";
import { contentHash, questionWhere, type QuestionFilter } from "./questions";
import { listSubscriptions, resolveAccess } from "./subscriptions";

const PAGE = 20;
const paged = <T,>(items: T[], total: number, page: number) => ({ items, total, page, pages: Math.max(1, Math.ceil(total / PAGE)) });
const window = (page: number) => ({ skip: (page - 1) * PAGE, take: PAGE });
type Sorted<K extends string> = { sort?: K; dir?: "asc" | "desc" };
const activePro = (now = new Date()): Prisma.SubscriptionWhereInput => ({ status: "ACTIVE", startsAt: { lte: now }, expiresAt: { gt: now } });

const ACTIVITY_DAYS = 14;
/** Counts per Bangladesh day, with the quiet days filled in as zero. */
async function getActivity() {
  const first = new Date(startOfDhakaDay().getTime() - (ACTIVITY_DAYS - 1) * 86_400_000);
  const [exams, users] = await Promise.all([
    db.exam.findMany({ where: { submittedAt: { gte: first } }, select: { submittedAt: true } }),
    db.user.findMany({ where: { role: "USER", createdAt: { gte: first } }, select: { createdAt: true } }),
  ]);
  const days = Array.from({ length: ACTIVITY_DAYS }, (_, i) => ({ date: new Date(first.getTime() + i * 86_400_000).toISOString(), exams: 0, signups: 0 }));
  const dayOf = (d: Date) => days[Math.floor((d.getTime() - first.getTime()) / 86_400_000)];
  for (const e of exams) { const d = dayOf(e.submittedAt!); if (d) d.exams++; }
  for (const u of users) { const d = dayOf(u.createdAt); if (d) d.signups++; }
  return days;
}

export async function getOverview() {
  await closeExpiredExams();
  const [users, pro, questions, archived, exams, running, today, avg, recent, bySubject, passed, activity] = await Promise.all([
    db.user.count({ where: { role: "USER" } }),
    db.user.count({ where: { role: "USER", subscriptions: { some: activePro() } } }),
    db.question.count({ where: { isActive: true } }),
    db.question.count({ where: { isActive: false } }),
    db.exam.count({ where: { status: "SUBMITTED" } }),
    db.exam.count({ where: { status: "IN_PROGRESS" } }),
    db.exam.count({ where: { startedAt: { gte: startOfDhakaDay() } } }),
    db.result.aggregate({ _avg: { percentage: true } }),
    listExams({ status: "SUBMITTED", mode: "all", page: 1 }),
    db.subject.findMany({ orderBy: { name: "asc" }, select: { name: true, topics: { select: { _count: { select: { questions: { where: { isActive: true } } } } } } } }),
    db.result.count({ where: { passed: true } }),
    getActivity(),
  ]);
  return {
    users, pro, free: users - pro, questions, archived, exams, running, today, averagePercentage: avg._avg.percentage === null ? null : Number(avg._avg.percentage),
    passRate: exams ? Math.round((passed / exams) * 100) : null, activity,
    recent: recent.items.slice(0, 6), questionsBySubject: bySubject.map((s) => ({ name: s.name, questions: s.topics.reduce((n, t) => n + t._count.questions, 0) })),
  };
}

// Questions
type QuestionInput = {
  topicId: string; text: string; optionA: string; optionB: string; optionC: string; optionD: string; correctOption: OptionKey; explanation: string; isActive: boolean;
};
const adminQuestionSelect = {
  id: true, externalId: true, topicId: true, text: true, optionA: true, optionB: true, optionC: true, optionD: true, correctOption: true, explanation: true, isActive: true,
  topic: { select: { name: true, subject: { select: { id: true, name: true } } } },
} satisfies Prisma.QuestionSelect;
export type AdminQuestion = Prisma.QuestionGetPayload<{ select: typeof adminQuestionSelect }>;

export async function listQuestions(f: QuestionFilter & { status: "active" | "archived" | "all"; page: number } & Sorted<"question" | "subject">) {
  const dir = f.dir ?? "asc";
  const orderBy: Prisma.QuestionOrderByWithRelationInput[] = f.sort === "question" ? [{ text: dir }] : f.sort === "subject" ? [{ topic: { subject: { name: dir } } }, { topic: { name: dir } }, { id: "asc" }] : [{ createdAt: "desc" }, { id: "asc" }];
  const where = { ...questionWhere(f), ...(f.status !== "all" && { isActive: f.status === "active" }) };
  const [total, items] = await Promise.all([
    db.question.count({ where }),
    db.question.findMany({ where, select: adminQuestionSelect, orderBy, ...window(f.page) }),
  ]);
  return paged(items, total, f.page);
}
const withHash = (q: QuestionInput) => {
  const data = { ...q, text: q.text.normalize("NFC") };
  return { ...data, contentHash: contentHash(data.text) };
};
const duplicateGuard = async (hash: string, exceptId?: string) => {
  const clash = await db.question.findUnique({ where: { contentHash: hash }, select: { id: true } });
  if (clash && clash.id !== exceptId) throw new ApiError(409, "DUPLICATE", "This question is already in the bank.", { text: "Duplicate question" });
};
const topicGuard = async (id: string) => {
  if (!(await db.topic.findUnique({ where: { id }, select: { id: true } }))) throw new ApiError(422, "VALIDATION_ERROR", "Choose a topic.", { topicId: "Choose a topic" });
};
export async function createQuestion(input: QuestionInput) {
  const data = withHash(input);
  await Promise.all([topicGuard(data.topicId), duplicateGuard(data.contentHash)]);
  return db.question.create({ data, select: adminQuestionSelect });
}
export async function updateQuestion(id: string, input: QuestionInput) {
  const data = withHash(input);
  await Promise.all([topicGuard(data.topicId), duplicateGuard(data.contentHash, id)]);
  return db.question.update({ where: { id }, data, select: adminQuestionSelect });
}
/** Questions used in an exam are archived, because deleting them would rewrite past results. */
export async function deleteQuestion(id: string) {
  return db.$transaction(async (tx) => {
    const question = await tx.question.findUnique({ where: { id }, select: { _count: { select: { examAnswers: true } } } });
    if (!question) throw notFound("Question");
    if (question._count.examAnswers > 0) {
      await tx.question.update({ where: { id }, data: { isActive: false } });
      return { outcome: "archived" as const };
    }
    await tx.question.delete({ where: { id } });
    return { outcome: "deleted" as const };
  });
}

// Subjects and topics
export const listSubjects = async () =>
  (await db.subject.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, topics: { select: { _count: { select: { questions: true } } } } } }))
    .map((s) => ({ id: s.id, name: s.name, topicCount: s.topics.length, questionCount: s.topics.reduce((n, t) => n + t._count.questions, 0) }));
export const listTopics = async (subjectId?: string) =>
  (await db.topic.findMany({
    where: { subjectId }, orderBy: [{ subject: { name: "asc" } }, { name: "asc" }],
    select: { id: true, name: true, subjectId: true, subject: { select: { name: true } }, _count: { select: { questions: true } } },
  })).map((t) => ({ id: t.id, name: t.name, subjectId: t.subjectId, subjectName: t.subject.name, questionCount: t._count.questions }));

const nfc = (s: string) => s.normalize("NFC");
export const createSubject = (name: string) => db.subject.create({ data: { name: nfc(name) } });
export const renameSubject = (id: string, name: string) => db.subject.update({ where: { id }, data: { name: nfc(name) } });
export async function deleteSubject(id: string) {
  const topics = await db.topic.count({ where: { subjectId: id } });
  if (topics) throw new ApiError(409, "IN_USE", `This subject still has ${topics} ${topics === 1 ? "topic" : "topics"}. Move or delete them first.`);
  await db.subject.delete({ where: { id } });
}
export const createTopic = (subjectId: string, name: string) => db.topic.create({ data: { subjectId, name: nfc(name) } });
export const updateTopic = (id: string, subjectId: string, name: string) => db.topic.update({ where: { id }, data: { subjectId, name: nfc(name) } });
export async function deleteTopic(id: string) {
  const questions = await db.question.count({ where: { topicId: id } });
  if (questions) throw new ApiError(409, "IN_USE", `This topic still has ${questions} ${questions === 1 ? "question" : "questions"}, archived ones included. Move or delete them first.`);
  await db.topic.delete({ where: { id } });
}

// Users and subscriptions
export async function listUsers(f: { q?: string; plan: "all" | "FREE" | "PRO"; page: number } & Sorted<"name" | "exams" | "joined">) {
  const dir = f.dir ?? "asc";
  const orderBy: Prisma.UserOrderByWithRelationInput[] = [f.sort === "name" ? { fullName: dir } : f.sort === "exams" ? { exams: { _count: dir } } : { createdAt: f.sort ? dir : "desc" }, { id: "asc" }];
  const now = new Date();
  const where: Prisma.UserWhereInput = {
    ...(f.q && { OR: [{ fullName: { contains: f.q, mode: "insensitive" } }, { email: { contains: f.q, mode: "insensitive" } }] }),
    ...(f.plan === "PRO" && { subscriptions: { some: activePro(now) } }),
    ...(f.plan === "FREE" && { subscriptions: { none: activePro(now) } }),
  };
  const [total, rows] = await Promise.all([
    db.user.count({ where }),
    db.user.findMany({
      where, orderBy, ...window(f.page),
      select: { ...safeUserSelect, subscriptions: { orderBy: { expiresAt: "desc" }, take: 5 }, _count: { select: { exams: true } } },
    }),
  ]);
  return paged(
    rows.map(({ subscriptions, _count, ...u }) => {
      const active = subscriptions.find((s) => s.status === "ACTIVE" && s.startsAt <= now && s.expiresAt > now);
      const latest = active ?? subscriptions[0];
      return {
        ...u, createdAt: u.createdAt.toISOString(), examCount: _count.exams, plan: active ? ("PRO" as const) : ("FREE" as const),
        // An ACTIVE row past its date has ended, even if nothing has relabelled it yet.
        lastStatus: active ? "ACTIVE" : latest ? (latest.status === "CANCELLED" ? "CANCELLED" : "EXPIRED") : null,
        startsAt: latest?.startsAt.toISOString() ?? null, expiresAt: latest?.expiresAt.toISOString() ?? null,
      };
    }),
    total, f.page,
  );
}
export type AdminUserRow = Awaited<ReturnType<typeof listUsers>>["items"][number];

export async function getUserDetail(id: string) {
  await closeExpiredExams(id);
  const user = await db.user.findUnique({ where: { id }, select: safeUserSelect });
  if (!user) throw notFound("User");
  const access = await resolveAccess(id);
  const [exams, subscriptions, vault, mastered] = await Promise.all([
    db.exam.findMany({ where: { userId: id }, orderBy: { startedAt: "desc" }, take: 50, include: { result: true } }),
    listSubscriptions(id),
    db.mistakeVault.count({ where: { userId: id } }),
    db.mistakeVault.count({ where: { userId: id, masteredAt: { not: null } } }),
  ]);
  return { user, access, exams: exams.map((e) => toExamRow({ ...e, user })), subscriptions, vault, mastered };
}

// Exams
type ExamRow = Prisma.ExamGetPayload<{ include: { result: true } }> & { user: { id: string; fullName: string; email: string } };
const toExamRow = (e: ExamRow) => ({
  id: e.id, mode: e.mode, status: e.status, startedAt: e.startedAt.toISOString(), submittedAt: e.submittedAt?.toISOString() ?? null, expiresAt: e.expiresAt.toISOString(),
  autoSubmitted: e.autoSubmitted, questionCount: e.questionCount, user: { id: e.user.id, fullName: e.user.fullName, email: e.user.email },
  result: e.result && { id: e.result.id, score: Number(e.result.score), totalMarks: Number(e.result.totalMarks), percentage: Number(e.result.percentage), passed: e.result.passed },
});
export type AdminExamRow = ReturnType<typeof toExamRow>;

export async function listExams(f: { q?: string; status: "all" | "IN_PROGRESS" | "SUBMITTED"; mode: "all" | "FULL_MOCK" | "QUICK_COMMUTE"; page: number } & Sorted<"candidate" | "started" | "score">) {
  await closeExpiredExams();
  const dir = f.dir ?? "asc";
  const orderBy: Prisma.ExamOrderByWithRelationInput[] = [f.sort === "candidate" ? { user: { fullName: dir } } : f.sort === "score" ? { result: { percentage: dir } } : { startedAt: f.sort ? dir : "desc" }, { id: "asc" }];
  const where: Prisma.ExamWhereInput = {
    ...(f.status !== "all" && { status: f.status }), ...(f.mode !== "all" && { mode: f.mode }),
    ...(f.q && { user: { OR: [{ fullName: { contains: f.q, mode: "insensitive" } }, { email: { contains: f.q, mode: "insensitive" } }] } }),
  };
  const [total, rows] = await Promise.all([
    db.exam.count({ where }),
    db.exam.findMany({ where, orderBy, ...window(f.page), include: { result: true, user: { select: { id: true, fullName: true, email: true } } } }),
  ]);
  return paged(rows.map(toExamRow), total, f.page);
}
