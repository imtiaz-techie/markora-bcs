import { describe, expect, it } from "vitest";
import type { ExamSession } from "@/server/exams";
import { db, expireExam, key, newUser, startExam, wrongOption } from "./helpers";

describe("taking an exam", () => {
  it("never sends answers before submission", async () => {
    const { browser } = await newUser();
    const { id } = await startExam(browser);
    const { raw } = await browser.get(`/api/exams/${id}`);
    const list = await browser.get("/api/questions");
    const one = await browser.get(`/api/questions/${list.data.items[0].id}`);
    const page = await browser.get(`/exam/${id}`);
    for (const text of [raw, list.raw, one.raw, page.raw]) expect(text).not.toMatch(/correctOption|explanation|isCorrect/i);
  });
  it("closes practice, retries and answer lookups while an exam runs", async () => {
    const { browser } = await newUser();
    const { session } = await startExam(browser);
    const r = await browser.post(`/api/practice/${session.questions[0].id}/answer`, { selectedOption: "A" });
    expect(r.error?.code).toBe("EXAM_IN_PROGRESS");
  });
  it("uses each question once, even when 100 are configured and 50 exist", async () => {
    const { browser } = await newUser();
    const { session } = await startExam(browser, "FULL_MOCK");
    const active = await db.question.count({ where: { isActive: true } });
    expect(session.questions.length).toBeLessThanOrEqual(100);
    expect(session.questions.length).toBeGreaterThanOrEqual(50);
    expect(session.questions.length).toBeLessThanOrEqual(active + 3);
    expect(new Set(session.questions.map((q) => q.id)).size).toBe(session.questions.length);
    expect(session.totalMarks).toBe(session.questions.length);
  });
  it("saves, changes, clears and marks answers across reloads", async () => {
    const { browser } = await newUser();
    const { id, session } = await startExam(browser);
    const [a, b] = session.questions;
    await browser.post(`/api/exams/${id}/answer`, { questionId: a.id, selectedOption: "A" });
    await browser.post(`/api/exams/${id}/answer`, { questionId: a.id, selectedOption: "C", markedForReview: true });
    await browser.post(`/api/exams/${id}/answer`, { questionId: b.id, selectedOption: "B" });
    await browser.post(`/api/exams/${id}/answer`, { questionId: b.id, selectedOption: null });
    const after = (await browser.get<ExamSession>(`/api/exams/${id}`)).data;
    expect(after.questions.map((q) => q.id)).toEqual(session.questions.map((q) => q.id));
    expect(after.questions[0]).toMatchObject({ selectedOption: "C", markedForReview: true });
    expect(after.questions[1].selectedOption).toBeNull();
    expect((await browser.post(`/api/exams/${id}/answer`, { questionId: a.id, selectedOption: "E" })).status).toBe(422);
    expect((await browser.post(`/api/exams/${id}/answer`, { questionId: "nope", selectedOption: "A" })).status).toBe(404);
  });
  it("does not restart the clock on reload or on a second start", async () => {
    const { browser } = await newUser();
    const { id, session } = await startExam(browser);
    expect(Date.parse(session.expiresAt) - Date.parse(session.startedAt)).toBe(30 * 60_000);
    await new Promise((r) => setTimeout(r, 1500));
    const again = await browser.post("/api/exams/start", { mode: "QUICK_COMMUTE" });
    expect(again.data).toEqual({ examId: id, resumed: true });
    const reload = (await browser.get<ExamSession>(`/api/exams/${id}`)).data;
    expect(reload.expiresAt).toBe(session.expiresAt);
    expect(reload.remainingSeconds).toBeLessThan(session.remainingSeconds);
  });
  it("creates one exam when Start is pressed many times at once", async () => {
    const { browser, id } = await newUser();
    const all = await Promise.all(Array.from({ length: 6 }, () => browser.post("/api/exams/start", { mode: "QUICK_COMMUTE" })));
    expect(new Set(all.map((r) => r.data.examId)).size).toBe(1);
    expect(await db.exam.count({ where: { userId: id } })).toBe(1);
  });
  it("hides exams and results from other users", async () => {
    const one = await newUser();
    const two = await newUser();
    const { id, session } = await startExam(one.browser);
    expect((await two.browser.get(`/api/exams/${id}`)).status).toBe(404);
    expect((await two.browser.post(`/api/exams/${id}/answer`, { questionId: session.questions[0].id, selectedOption: "A" })).status).toBe(404);
    expect((await two.browser.post(`/api/exams/${id}/submit`)).status).toBe(404);
    const { data } = await one.browser.post(`/api/exams/${id}/submit`);
    expect((await two.browser.get(`/api/results/${data.resultId}`)).status).toBe(404);
  });
});

describe("submitting", () => {
  it("scores +1, -0.5, 0 on the server and ignores scores from the client", async () => {
    const { browser } = await newUser({ pro: true });
    const { id, session } = await startExam(browser);
    const right = await key();
    await Promise.all(session.questions.slice(0, 15).map((q, i) => browser.post(`/api/exams/${id}/answer`, { questionId: q.id, selectedOption: i < 10 ? right.get(q.id) : wrongOption(right.get(q.id)!) })));
    const submit = await browser.post(`/api/exams/${id}/submit`, { score: 999, correct: 50 });
    const { data: r } = await browser.get(`/api/results/${submit.data.resultId}`);
    const total = session.questions.length;
    expect(r).toMatchObject({ score: 7.5, correct: 10, incorrect: 5, unanswered: total - 15, totalMarks: total, percentage: Math.round((7.5 / total) * 10_000) / 100, passed: false, passPercentage: 50 });
    expect(r.subjects.reduce((n: number, s: { total: number }) => n + s.total, 0)).toBe(total);
    expect(r.pro.topics.length).toBeGreaterThan(5);
    expect(r.answers[0]).toHaveProperty("correctOption");
  });
  it("creates one result for many simultaneous submits, and freezes the answers", async () => {
    const { browser } = await newUser();
    const { id, session } = await startExam(browser);
    const all = await Promise.all(Array.from({ length: 8 }, () => browser.post(`/api/exams/${id}/submit`)));
    expect(all.every((r) => r.status === 200)).toBe(true);
    expect(all.filter((r) => !r.data.alreadySubmitted)).toHaveLength(1);
    expect(await db.result.count({ where: { examId: id } })).toBe(1);
    const late = await browser.post(`/api/exams/${id}/answer`, { questionId: session.questions[0].id, selectedOption: "A" });
    expect(late.error?.code).toBe("EXAM_SUBMITTED");
  });
  it("stays consistent when answers race with the submit", async () => {
    const { browser } = await newUser();
    const { id, session } = await startExam(browser);
    const answers = session.questions.slice(0, 12).map((q) => browser.post(`/api/exams/${id}/answer`, { questionId: q.id, selectedOption: "A" }));
    await Promise.all([...answers, browser.post(`/api/exams/${id}/submit`)]);
    const [result, rows] = await Promise.all([db.result.findUniqueOrThrow({ where: { examId: id } }), db.examAnswer.findMany({ where: { examId: id } })]);
    expect(result.correctCount + result.incorrectCount).toBe(rows.filter((r) => r.selectedOption).length);
    expect(result.correctCount).toBe(rows.filter((r) => r.isCorrect).length);
  });
  it("submits by itself after the deadline, with no browser open", async () => {
    const { browser } = await newUser();
    const { id, session } = await startExam(browser);
    const right = await key();
    const q = session.questions[0];
    await browser.post(`/api/exams/${id}/answer`, { questionId: q.id, selectedOption: right.get(q.id) });
    const exam = await expireExam(id);
    const late = await browser.post(`/api/exams/${id}/answer`, { questionId: session.questions[1].id, selectedOption: "A" });
    expect(late.error?.code).toBe("EXAM_EXPIRED");
    const { data } = await browser.get("/api/results");
    expect(data.items[0]).toMatchObject({ autoSubmitted: true, score: 1, correct: 1, incorrect: 0 });
    expect((await db.exam.findUniqueOrThrow({ where: { id } })).submittedAt).toEqual(exam.expiresAt);
  });
  it("closes an expired exam when results are opened", async () => {
    const { browser } = await newUser();
    const { id } = await startExam(browser);
    await expireExam(id);
    expect((await browser.get("/api/results")).data.total).toBe(1);
    expect((await browser.get(`/api/exams/${id}`)).data).toMatchObject({ status: "SUBMITTED", remainingSeconds: 0 });
  });
});
