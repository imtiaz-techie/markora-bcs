import { describe, expect, it } from "vitest";
import { admin, Browser, db, newUser, PASSWORD } from "./helpers";

describe("registration and login", () => {
  it("registers, stores only a hash, and opens a session", async () => {
    const { browser, email, id } = await newUser();
    const row = await db.user.findUniqueOrThrow({ where: { id } });
    expect(row.passwordHash).toMatch(/^\$2[aby]\$12\$/);
    const me = await browser.get("/api/auth/me");
    expect(me.data).toMatchObject({ user: { email, role: "USER" }, subscription: { plan: "FREE" } });
    expect(me.raw).not.toMatch(/passwordHash|\$2[aby]\$/);
    expect(browser.setCookie).toMatch(/HttpOnly/i);
    expect(browser.setCookie).toMatch(/SameSite=lax/i);
    expect(browser.setCookie).toMatch(/Secure/i);
    expect(await db.session.count({ where: { tokenHash: browser.cookie.split("=")[1] } })).toBe(0);
  });
  it("ignores a role sent by the client", async () => {
    const r = await new Browser().post("/api/auth/register", { fullName: "Sneaky", email: `x${Date.now()}@example.test`, password: PASSWORD, targetBatch: "50th", role: "ADMIN" });
    expect(r.data.user.role).toBe("USER");
  });
  it("rejects weak input and duplicate emails", async () => {
    const { email } = await newUser();
    const weak = await new Browser().post("/api/auth/register", { fullName: "A", email: "nope", password: "short", targetBatch: "x" });
    expect(weak.status).toBe(422);
    expect(Object.keys(weak.error!.fields!).sort()).toEqual(["email", "fullName", "password", "targetBatch"]);
    expect((await new Browser().post("/api/auth/register", { fullName: "Other", email: email.toUpperCase(), password: PASSWORD, targetBatch: "50th" })).status).toBe(409);
  });
  it("gives the same answer for a wrong password and an unknown email", async () => {
    const { email } = await newUser();
    const wrong = await new Browser().post("/api/auth/login", { email, password: "wrong-pass-1" });
    const unknown = await new Browser().post("/api/auth/login", { email: "nobody@example.test", password: "wrong-pass-1" });
    expect([wrong.status, unknown.status]).toEqual([401, 401]);
    expect(wrong.error).toEqual(unknown.error);
    expect((await new Browser().post("/api/auth/login", { email, password: PASSWORD })).status).toBe(200);
  });
  it("limits password guessing on one account, whatever the address", async () => {
    const { email } = await newUser();
    const tries = await Promise.all(Array.from({ length: 12 }, () => new Browser().post("/api/auth/login", { email, password: "wrong-pass-1" })));
    expect(tries.filter((t) => t.status === 429)).toHaveLength(2);
  });
  it("logout ends the session on the server", async () => {
    const { browser } = await newUser();
    const old = browser.cookie;
    await browser.post("/api/auth/logout");
    browser.cookie = old;
    expect((await browser.get("/api/auth/me")).status).toBe(401);
  });
  it("changing the password signs out other devices", async () => {
    const { browser, email } = await newUser();
    const other = new Browser();
    await other.post("/api/auth/login", { email, password: PASSWORD });
    expect((await browser.post("/api/auth/password", { currentPassword: "bad", newPassword: "another-pass-2" })).status).toBe(400);
    expect((await browser.post("/api/auth/password", { currentPassword: PASSWORD, newPassword: "another-pass-2" })).status).toBe(200);
    expect((await other.get("/api/auth/me")).status).toBe(401);
    expect((await browser.get("/api/auth/me")).status).toBe(200);
  });
  it("blocks cross-site posts", async () => {
    const { browser } = await newUser();
    expect((await browser.call("POST", "/api/exams/start", { mode: "QUICK_COMMUTE" }, { Origin: "https://evil.example" })).error?.code).toBe("BAD_ORIGIN");
    expect((await browser.call("POST", "/api/exams/start", { mode: "QUICK_COMMUTE" }, { Origin: "null" })).status).toBe(403);
  });
});

describe("admin protection", () => {
  const endpoints: [string, string][] = [
    ["GET", "overview"], ["GET", "questions"], ["POST", "questions"], ["PUT", "questions/x"], ["DELETE", "questions/x"], ["GET", "subjects"], ["POST", "subjects"], ["PUT", "subjects/x"], ["DELETE", "subjects/x"],
    ["GET", "topics"], ["POST", "topics"], ["PUT", "topics/x"], ["DELETE", "topics/x"], ["GET", "users"], ["GET", "users/x"], ["POST", "users/x/subscription"], ["GET", "exams"], ["GET", "results/x"], ["GET", "settings"], ["PATCH", "settings"],
  ];
  it("every admin endpoint refuses visitors (401) and normal users (403)", async () => {
    const { browser } = await newUser({ pro: true });
    for (const [method, path] of endpoints) {
      const body = method === "GET" ? undefined : {};
      expect((await new Browser().call(method, `/api/admin/${path}`, body)).status, `visitor ${method} ${path}`).toBe(401);
      expect((await browser.call(method, `/api/admin/${path}`, body)).status, `user ${method} ${path}`).toBe(403);
    }
  });
  it("admin pages redirect everyone else and leak nothing", async () => {
    const { browser } = await newUser();
    for (const path of ["/admin", "/admin/users", "/admin/questions", "/admin/settings"]) {
      expect((await new Browser().get(path)).status).toBe(307);
      const asUser = await browser.get(path);
      expect(asUser.raw).not.toMatch(/Platform overview|Demo Admin|Save marking/);
    }
    expect((await (await admin()).get("/admin")).raw).toContain("Platform overview");
  });
});
