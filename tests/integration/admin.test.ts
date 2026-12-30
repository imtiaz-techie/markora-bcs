import { randomUUID } from "node:crypto";
import { describe, expect, it } from "vitest";
import { importQuestions } from "@/server/questions";
import { admin, db, newUser, startExam } from "./helpers";

const uniq = () => randomUUID().slice(0, 8);
async function newTopic(boss: Awaited<ReturnType<typeof admin>>) {
  const subject = (await boss.post("/api/admin/subjects", { name: `Subject ${uniq()}` })).data;
  const topic = (await boss.post("/api/admin/topics", { subjectId: subject.id, name: "Topic" })).data;
  return { subject, topic };
}
// Inactive, so exams running in other test files never pick these up.
const draft = (topicId: string, text = `প্রশ্ন ${uniq()}`) => ({ topicId, text, optionA: "এক", optionB: "দুই", optionC: "তিন", optionD: "চার", correctOption: "B", explanation: "ব্যাখ্যা", isActive: false });

describe("question bank", () => {
  it("adds, edits, finds and deletes; blocks duplicates and bad input", async () => {
    const boss = await admin();
    const { subject, topic } = await newTopic(boss);
    const q = draft(topic.id);
    const made = await boss.post("/api/admin/questions", q);
    expect(made.status).toBe(201);
    expect((await boss.post("/api/admin/questions", { ...q, text: ` ${q.text}?? ` })).status).toBe(409);
    expect((await boss.post("/api/admin/questions", { ...draft(topic.id), optionD: "এক" })).status).toBe(422);
    expect((await boss.post("/api/admin/questions", draft("missing"))).status).toBe(422);
    const edited = await boss.call("PUT", `/api/admin/questions/${made.data.id}`, { ...q, optionA: "শূন্য" });
    expect(edited.data.optionA).toBe("শূন্য");
    const found = await boss.get(`/api/admin/questions?subjectId=${subject.id}&topicId=${topic.id}&status=all&q=${encodeURIComponent(q.text)}`);
    expect(found.data.total).toBe(1);
    expect((await boss.call("DELETE", `/api/admin/topics/${topic.id}`)).status).toBe(409);
    expect((await boss.call("DELETE", `/api/admin/questions/${made.data.id}`)).data.outcome).toBe("deleted");
    expect((await boss.call("DELETE", `/api/admin/subjects/${subject.id}`)).status).toBe(409);
    expect((await boss.call("PUT", `/api/admin/topics/${topic.id}`, { subjectId: subject.id, name: "Renamed" })).data.name).toBe("Renamed");
    expect((await boss.call("DELETE", `/api/admin/topics/${topic.id}`)).status).toBe(200);
    expect((await boss.call("PUT", `/api/admin/subjects/${subject.id}`, { name: `Subject ${uniq()}` })).status).toBe(200);
    expect((await boss.call("DELETE", `/api/admin/subjects/${subject.id}`)).status).toBe(200);
  });
  it("archives a question that a past exam used", async () => {
    const boss = await admin();
    const { topic } = await newTopic(boss);
    const { id: questionId } = (await boss.post("/api/admin/questions", draft(topic.id))).data;
    const { browser } = await newUser();
    const { id } = await startExam(browser);
    await db.examAnswer.create({ data: { examId: id, questionId, position: 999 } });
    expect((await boss.call("DELETE", `/api/admin/questions/${questionId}`)).data.outcome).toBe("archived");
    expect(await db.examAnswer.count({ where: { questionId } })).toBe(1);
  });
  it("import is repeatable and adds no duplicates", async () => {
    const id = uniq();
    const row = { externalId: `IMP-${id}`, subject: `Import ${id}`, topic: "T", text: `Import question ${id}`, options: { A: "a", B: "b", C: "c", D: "d" }, correctOption: "A" as const, explanation: "" };
    expect(await importQuestions([row])).toMatchObject({ created: 1, updated: 0 });
    expect(await importQuestions([{ ...row, explanation: "new" }])).toMatchObject({ created: 0, updated: 1 });
    expect(await importQuestions([{ ...row, externalId: `NEW-${id}` }])).toMatchObject({ created: 0, updated: 1 });
    const stored = await db.question.findMany({ where: { text: row.text } });
    expect(stored).toHaveLength(1);
    await db.question.delete({ where: { id: stored[0].id } });
  });
});

describe("platform and people", () => {
  it("changes settings for new exams only, and validates them", async () => {
    const boss = await admin();
    const { browser } = await newUser();
    const before = await startExam(browser, "FULL_MOCK");
    expect((await boss.call("PATCH", "/api/admin/settings", { fullMockDurationMinutes: 0 })).status).toBe(422);
    expect((await boss.call("PATCH", "/api/admin/settings", { fullMockDurationMinutes: null })).status).toBe(422);
    expect((await boss.call("PATCH", "/api/admin/settings", { fullMockDurationMinutes: 45 })).data).toMatchObject({ fullMockDurationMinutes: 45, incorrectPenalty: 0.5 });
    const after = await startExam((await newUser()).browser, "FULL_MOCK");
    await boss.call("PATCH", "/api/admin/settings", { fullMockDurationMinutes: 60 });
    expect(after.session.durationSeconds).toBe(45 * 60);
    expect((await browser.get(`/api/exams/${before.id}`)).data.durationSeconds).toBe(60 * 60);
  });
  it("lists users, plans, exams and results without password hashes", async () => {
    const boss = await admin();
    const { browser, email, id } = await newUser({ pro: true });
    const exam = await startExam(browser);
    const { data } = await browser.post(`/api/exams/${exam.id}/submit`);
    const users = await boss.get(`/api/admin/users?q=${email}&plan=PRO`);
    expect(users.data.items).toHaveLength(1);
    expect(users.data.items[0]).toMatchObject({ email, plan: "PRO", examCount: 1 });
    expect((await boss.get(`/api/admin/users?q=${email}&plan=FREE`)).data.total).toBe(0);
    const detail = await boss.get(`/api/admin/users/${id}`);
    expect(detail.data.exams).toHaveLength(1);
    expect(users.raw + detail.raw).not.toMatch(/passwordHash|\$2[aby]\$/);
    expect((await boss.get(`/api/admin/exams?q=${email}&status=SUBMITTED`)).data.total).toBe(1);
    expect((await boss.get(`/api/admin/results/${data.resultId}`)).data.user.email).toBe(email);
    expect((await boss.get("/api/admin/overview")).data.users).toBeGreaterThan(0);
  });
});
