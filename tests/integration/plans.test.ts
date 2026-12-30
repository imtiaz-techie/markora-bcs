import { describe, expect, it } from "vitest";
import { admin, db, expireExam, key, newUser, startExam, wrongOption } from "./helpers";

const pastPro = (userId: string) => db.subscription.updateMany({ where: { userId }, data: { startsAt: new Date(Date.now() - 2 * 86_400_000), expiresAt: new Date(Date.now() - 1000) } });

describe("Free and Pro", () => {
  it("allows one free mock a month and one free run a day, and no limit on Pro", async () => {
    const { browser } = await newUser();
    for (const mode of ["FULL_MOCK", "QUICK_COMMUTE"]) {
      const { id } = await startExam(browser, mode);
      await browser.post(`/api/exams/${id}/submit`);
      expect((await browser.post("/api/exams/start", { mode })).error?.code).toBe("PRO_REQUIRED");
    }
    await browser.post("/api/subscriptions/checkout", { plan: "PRO", confirm: true });
    for (const mode of ["FULL_MOCK", "QUICK_COMMUTE"]) { const { id } = await startExam(browser, mode); await browser.post(`/api/exams/${id}/submit`); }
  });
  it("counts free practice per day, exactly, under parallel requests", async () => {
    const { browser, id } = await newUser();
    const q = await db.question.findFirstOrThrow();
    const all = await Promise.all(Array.from({ length: 25 }, () => browser.post(`/api/practice/${q.id}/answer`, { selectedOption: "A" })));
    expect(all.filter((r) => r.status === 200)).toHaveLength(20);
    expect(all.filter((r) => r.error?.code === "PRO_REQUIRED")).toHaveLength(5);
    await db.practiceAttempt.updateMany({ where: { userId: id }, data: { createdAt: new Date(Date.now() - 86_400_000) } });
    expect((await browser.post(`/api/practice/${q.id}/answer`, { selectedOption: "A" })).status).toBe(200);
  });
  it("does not send Pro analytics to Free users", async () => {
    const { browser } = await newUser();
    const { id } = await startExam(browser);
    const { data } = await browser.post(`/api/exams/${id}/submit`);
    const r = (await browser.get(`/api/results/${data.resultId}`)).data;
    expect(r.pro).toBeNull();
    expect(r.subjects).toHaveLength(10);
  });
  it("needs explicit confirmation, and one purchase survives double clicks", async () => {
    const { browser, id } = await newUser();
    expect((await browser.post("/api/subscriptions/checkout", { plan: "PRO" })).status).toBe(422);
    const all = await Promise.all(Array.from({ length: 5 }, () => browser.post("/api/subscriptions/checkout", { plan: "PRO", confirm: true })));
    expect(all.map((r) => r.status).sort()).toEqual([201, 409, 409, 409, 409]);
    const sub = await db.subscription.findFirstOrThrow({ where: { userId: id } });
    expect(sub.expiresAt.getTime() - sub.startsAt.getTime()).toBe(30 * 86_400_000);
  });
  it("returns to Free limits when Pro expires", async () => {
    const { browser, id } = await newUser({ pro: true });
    const { id: exam } = await startExam(browser);
    await expireExam(exam);
    expect((await browser.post("/api/ai/weakness-analysis", { kind: "WEAKNESS" })).status).toBe(200);
    await pastPro(id);
    expect((await browser.get("/api/auth/me")).data.subscription.plan).toBe("FREE");
    expect((await browser.post("/api/ai/weakness-analysis", { kind: "WEAKNESS" })).error?.code).toBe("PRO_REQUIRED");
    const { data } = await browser.get("/api/subscriptions");
    expect(data).toMatchObject({ current: { isPro: false }, history: [{ status: "EXPIRED" }] });
    expect((await browser.post("/api/subscriptions/checkout", { plan: "PRO", confirm: true })).status).toBe(201);
  });
  it("lets a user cancel, and an admin grant, extend and end Pro", async () => {
    const { browser, id } = await newUser({ pro: true });
    expect((await browser.post("/api/subscriptions/cancel")).status).toBe(200);
    expect((await browser.get("/api/auth/me")).data.subscription.isPro).toBe(false);
    const boss = await admin();
    const first = await boss.post(`/api/admin/users/${id}/subscription`, { action: "grant", days: 10 });
    const second = await boss.post(`/api/admin/users/${id}/subscription`, { action: "grant", days: 5 });
    expect(Date.parse(second.data.expiresAt) - Date.parse(first.data.expiresAt)).toBe(5 * 86_400_000);
    expect((await boss.post(`/api/admin/users/${id}/subscription`, { action: "cancel" })).data.isPro).toBe(false);
  });
});

describe("Mistake Vault", () => {
  it("collects wrong and blank answers, then masters after three in a row", async () => {
    const { browser } = await newUser({ pro: true });
    const { id, session } = await startExam(browser);
    const right = await key();
    const [good, bad] = session.questions;
    await browser.post(`/api/exams/${id}/answer`, { questionId: good.id, selectedOption: right.get(good.id) });
    await browser.post(`/api/exams/${id}/answer`, { questionId: bad.id, selectedOption: wrongOption(right.get(bad.id)!) });
    await browser.post(`/api/exams/${id}/submit`);
    const list = await browser.get("/api/mistakes");
    expect(list.data.counts).toMatchObject({ all: session.questions.length - 1, mastered: 0, hidden: 0 });
    expect(list.raw).not.toMatch(/correctOption|explanation/);
    const rows = await db.mistakeVault.findMany({ where: { user: { exams: { some: { id } } } } });
    expect(rows.some((r) => r.questionId === good.id)).toBe(false);
    const row = rows.find((r) => r.questionId === bad.id)!;
    expect(row.lastReason).toBe("INCORRECT");
    expect(rows.filter((r) => r.lastReason === "UNANSWERED")).toHaveLength(session.questions.length - 2);

    const correct = right.get(bad.id)!;
    const retry = (selectedOption: string) => browser.post(`/api/mistakes/${row.id}/retry`, { selectedOption });
    await retry(correct); await retry(correct);
    expect((await retry(wrongOption(correct))).data).toMatchObject({ isCorrect: false, consecutiveCorrect: 0, mastered: false });
    await retry(correct); await retry(correct);
    expect((await retry(correct)).data).toMatchObject({ mastered: true, justMastered: true, consecutiveCorrect: 3 });
    const mastered = (await browser.get("/api/mistakes?status=mastered")).data;
    expect(mastered.items).toHaveLength(1);
    expect(mastered.items[0]).toMatchObject({ id: row.id, retryCount: 6 });
    const filtered = (await browser.get(`/api/mistakes?status=all&q=${encodeURIComponent(bad.text.slice(0, 20))}`)).data;
    expect(filtered.items.some((m: { id: string }) => m.id === row.id)).toBe(true);
  });
  it("limits Free to the latest 10 mistakes and 5 retries a day", async () => {
    const { browser, id: userId } = await newUser();
    const { id } = await startExam(browser);
    await browser.post(`/api/exams/${id}/submit`);
    const { data } = await browser.get("/api/mistakes?status=all");
    expect(data.items).toHaveLength(10);
    expect(data.counts.hidden).toBe(data.counts.all - 10);
    const visible = new Set(data.items.map((m: { id: string }) => m.id));
    const hidden = (await db.mistakeVault.findMany({ where: { userId } })).find((m) => !visible.has(m.id))!;
    expect((await browser.post(`/api/mistakes/${hidden.id}/retry`, { selectedOption: "A" })).error?.code).toBe("PRO_REQUIRED");
    const tries = await Promise.all(Array.from({ length: 7 }, () => browser.post(`/api/mistakes/${data.items[0].id}/retry`, { selectedOption: "A" })));
    expect(tries.filter((t) => t.status === 200)).toHaveLength(5);
  });
  it("does not let one user retry another user's mistake", async () => {
    const one = await newUser();
    const two = await newUser({ pro: true });
    const { id } = await startExam(one.browser);
    await one.browser.post(`/api/exams/${id}/submit`);
    const m = (await one.browser.get("/api/mistakes")).data.items[0];
    expect((await two.browser.post(`/api/mistakes/${m.id}/retry`, { selectedOption: "A" })).status).toBe(404);
  });
});
