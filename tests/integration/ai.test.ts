import { describe, expect, it } from "vitest";
import { newUser, startExam } from "./helpers";

async function proWithMistakes(base?: string) {
  const u = await newUser({ pro: true, base });
  const { id, session } = await startExam(u.browser);
  await u.browser.post(`/api/exams/${id}/submit`);
  return { ...u, questionId: session.questions[0].id };
}

describe("without an API key", () => {
  it("returns labelled fallback content in both languages", async () => {
    const { browser, questionId } = await proWithMistakes();
    const en = await browser.post("/api/ai/explain", { questionId, language: "EN" });
    expect(en.data).toMatchObject({ kind: "EXPLANATION", source: "FALLBACK", language: "EN" });
    expect(en.data.content.correctAnswer).toMatch(/^[A-D]\. /);
    const bn = await browser.post("/api/ai/explain", { questionId, language: "BN" });
    expect(bn.data.content.simply).toMatch(/[\u0980-\u09FF]/);
    for (const kind of ["WEAKNESS", "STRATEGY"]) expect((await browser.post("/api/ai/weakness-analysis", { kind, language: "EN" })).data).toMatchObject({ kind, source: "FALLBACK" });
  });
  it("is Pro only, needs results, and explains only the user's own mistakes", async () => {
    const free = await newUser();
    const { id, session } = await startExam(free.browser);
    await free.browser.post(`/api/exams/${id}/submit`);
    expect((await free.browser.post("/api/ai/explain", { questionId: session.questions[0].id })).error?.code).toBe("PRO_REQUIRED");
    expect((await free.browser.post("/api/ai/weakness-analysis", {})).error?.code).toBe("PRO_REQUIRED");
    const fresh = await newUser({ pro: true });
    expect((await fresh.browser.post("/api/ai/weakness-analysis", {})).error?.code).toBe("NO_DATA");
    expect((await fresh.browser.post("/api/ai/explain", { questionId: session.questions[0].id })).status).toBe(404);
  });
});

describe("with a model connected (stub server)", () => {
  const base = process.env.TEST_AI_BASE_URL!;
  it("uses the reply and labels it as AI; an API error or a timeout falls back", async () => {
    const { browser, questionId } = await proWithMistakes(base);
    const ok = await browser.post("/api/ai/explain", { questionId, language: "EN" });
    expect(ok.data).toMatchObject({ source: "OPENAI", content: { why: "stub why" } });
    expect(ok.raw).not.toContain("sk-stub");
    const failed = await browser.post("/api/ai/explain", { questionId, language: "BN" });
    expect(failed).toMatchObject({ status: 200, data: { source: "FALLBACK" } });
    const started = Date.now();
    const slow = await browser.post("/api/ai/weakness-analysis", { kind: "WEAKNESS", language: "EN" });
    expect(slow).toMatchObject({ status: 200, data: { source: "FALLBACK" } });
    expect(Date.now() - started).toBeLessThan(6000);
  });
  it("limits requests per user", async () => {
    const { browser, questionId } = await proWithMistakes(base);
    const all = await Promise.all(Array.from({ length: 33 }, () => browser.post("/api/ai/explain", { questionId, language: "EN" })));
    expect(all.filter((r) => r.status === 429)).toHaveLength(3);
  });
});
