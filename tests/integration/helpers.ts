import { randomUUID } from "node:crypto";
import { expect } from "vitest";
import { db } from "@/server/db";
import type { ExamSession } from "@/server/exams";

export { db };
const BASE = process.env.TEST_BASE_URL!;

export type Reply<T = any> = { status: number; data: T; error?: { code: string; message: string; fields?: Record<string, string> }; raw: string }; // eslint-disable-line @typescript-eslint/no-explicit-any

/** A separate browser: its own cookie and its own IP address, so rate limits do not mix between tests. */
export class Browser {
  cookie = "";
  setCookie = "";
  ip = `10.${[0, 0, 0].map(() => Math.floor(Math.random() * 255)).join(".")}`;
  constructor(private base = BASE) {}
  async call<T = any>(method: string, path: string, body?: unknown, headers: Record<string, string> = {}): Promise<Reply<T>> { // eslint-disable-line @typescript-eslint/no-explicit-any
    const res = await fetch(this.base + path, {
      method, redirect: "manual", body: body === undefined ? undefined : JSON.stringify(body),
      headers: { "Content-Type": "application/json", "X-Forwarded-For": this.ip, ...(this.cookie && { Cookie: this.cookie }), ...headers },
    });
    const set = res.headers.get("set-cookie");
    if (set) { this.setCookie = set; this.cookie = set.split(";")[0]; }
    const raw = await res.text();
    let json: { data?: T; error?: Reply["error"] } = {};
    try { json = JSON.parse(raw); } catch { /* HTML pages */ }
    return { status: res.status, data: json.data as T, error: json.error, raw };
  }
  get = <T = any>(path: string) => this.call<T>("GET", path); // eslint-disable-line @typescript-eslint/no-explicit-any
  post = <T = any>(path: string, body: unknown = {}) => this.call<T>("POST", path, body); // eslint-disable-line @typescript-eslint/no-explicit-any
}

export const PASSWORD = "correct-horse-1";
export async function newUser(options: { pro?: boolean; base?: string } = {}) {
  const browser = new Browser(options.base);
  const email = `t-${randomUUID()}@example.test`;
  const r = await browser.post("/api/auth/register", { fullName: "Test User", email, password: PASSWORD, targetBatch: "50th" });
  expect(r.status).toBe(201);
  if (options.pro) expect((await browser.post("/api/subscriptions/checkout", { plan: "PRO", confirm: true })).status).toBe(201);
  return { browser, email, id: r.data.user.id as string };
}
export async function admin() {
  const browser = new Browser();
  expect((await browser.post("/api/auth/login", { email: "admin@demo.markora.test", password: "test-admin-1" })).status).toBe(200);
  return browser;
}

export async function startExam(b: Browser, mode = "QUICK_COMMUTE") {
  const r = await b.post<{ examId: string }>("/api/exams/start", { mode });
  expect(r.status).toBe(200);
  const session = (await b.get<ExamSession>(`/api/exams/${r.data.examId}`)).data;
  return { id: r.data.examId, session };
}
export async function key() {
  const rows = await db.question.findMany({ select: { id: true, correctOption: true } });
  return new Map(rows.map((q) => [q.id, q.correctOption]));
}
export const wrongOption = (right: string) => (right === "A" ? "B" : "A");
/** Moves an exam into the past, as if the time had run out. */
export const expireExam = (id: string) => db.exam.update({ where: { id }, data: { startedAt: new Date(Date.now() - 3_600_000), expiresAt: new Date(Date.now() - 1000) } });
