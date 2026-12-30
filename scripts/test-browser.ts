/**
 * Drives the production build in a real Chrome or Edge, at phone and desktop sizes.
 * Needs `npm run build`, a database, and one earlier `npm run test:integration` (it seeds the test database).
 * Screenshots go to test-artifacts/.
 */
import "dotenv/config";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { chromium, type Browser, type Page } from "playwright-core";

const DB = process.env.TEST_DATABASE_URL ?? "postgresql://postgres:postgres@localhost:5544/markora_test";
if (!new URL(DB).pathname.endsWith("_test")) throw new Error("TEST_DATABASE_URL must name a database that ends in _test.");
process.env.DATABASE_URL = DB;
const PORT = 3110;
const BASE = `http://localhost:${PORT}`;
const OUT = "test-artifacts";
const SIZES = { phone: { width: 360, height: 740 }, desktop: { width: 1280, height: 850 } };
const CANDIDATES = [process.env.CHROME_PATH, "C:/Program Files/Google/Chrome/Application/chrome.exe", "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"];

const problems: string[] = [];
let checks = 0;
const ok = (value: unknown, message: string) => { checks++; assert.ok(value, message); };

async function open(browser: Browser, size: keyof typeof SIZES) {
  const context = await browser.newContext({
    viewport: SIZES[size], hasTouch: size === "phone", isMobile: size === "phone", baseURL: BASE,
    extraHTTPHeaders: { "X-Forwarded-For": `10.9.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}` },
  });
  const page = await context.newPage();
  page.on("pageerror", (e) => problems.push(`${size} ${page.url()} page error: ${e.message}`));
  page.on("console", (m) => { if (m.type() === "error" && !/ERR_INTERNET_DISCONNECTED|status of 4/.test(m.text())) problems.push(`${size} ${page.url()} console: ${m.text()}`); });
  return { context, page };
}
async function signUp(page: Page) {
  const email = `b-${Date.now()}-${Math.floor(Math.random() * 1e6)}@example.test`;
  await page.goto("/register");
  await page.getByLabel("Full name").fill("Rahim Test");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("correct-horse-1");
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL("**/dashboard");
  return email;
}
async function visit(page: Page, path: string, size: string, name = path) {
  const res = await page.goto(path, { waitUntil: "networkidle" });
  ok(res!.status() === 200, `${path} returned ${res!.status()}`);
  ok(await page.evaluate(() => getComputedStyle(document.body).display === "flex"), `${path} has no styles`);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  checks++;
  if (over > 0) problems.push(`${size} ${path} scrolls sideways by ${over}px`);
  await page.screenshot({ path: `${OUT}/${size}${name.replace(/[/?=]/g, "_")}.png`, fullPage: true });
}

/** The whole journey on a phone: exam, refresh, lost connection, submit, vault, checkout, AI. */
async function studentJourney(browser: Browser) {
  const { context, page } = await open(browser, "phone");
  await signUp(page);
  await page.goto("/dashboard/quick-run");
  await page.getByRole("button", { name: "Start exam" }).click();
  await page.waitForURL("**/exam/*");
  const url = page.url();
  const timer = page.getByTestId("timer");
  await page.waitForFunction(() => /\d\d:\d\d/.test(document.querySelector('[data-testid="timer"]')!.textContent!));
  const seconds = async () => { const [m, s] = (await timer.innerText()).trim().split(":").map(Number); return m * 60 + s; };
  const first = await seconds();
  ok(first <= 1800 && first > 1790, `timer starts at ${first}s`);
  const option = (k: string) => page.locator(`input[type=radio][value=${k}]`);
  const save = () => page.waitForResponse((r) => r.url().endsWith("/answer") && r.ok());

  await Promise.all([save(), page.locator("label", { has: option("B") }).click()]);
  await Promise.all([save(), page.locator("label", { has: option("C") }).click()]);
  await Promise.all([save(), page.getByRole("button", { name: "Mark for review" }).click()]);
  await page.screenshot({ path: `${OUT}/phone_exam.png` });
  await page.waitForTimeout(1500);
  await page.reload();
  await page.waitForFunction(() => /\d\d:\d\d/.test(document.querySelector('[data-testid="timer"]')!.textContent!));
  ok((await seconds()) < first, "refresh must not reset the timer");
  ok(await option("C").isChecked(), "the changed answer survives a refresh");
  ok((await page.getByRole("button", { name: "Mark for review" }).getAttribute("aria-pressed")) === "true", "the review mark survives a refresh");

  await page.getByRole("button", { name: "Next" }).click();
  await context.setOffline(true);
  await page.locator("label", { has: option("A") }).click();
  await page.getByText("Not saved, retrying").waitFor();
  await Promise.all([save(), context.setOffline(false)]);
  await page.getByText("Saved", { exact: true }).waitFor();
  checks++;

  await page.getByRole("button", { name: /Open question sheet/ }).click();
  await page.getByRole("button", { name: /^Question 2, answered/ }).waitFor();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/phone_exam_sheet.png` });
  await page.getByRole("button", { name: /^Question 1, answered, marked for review/ }).click();
  await page.getByRole("button", { name: "Submit", exact: true }).click();
  await page.getByText(/You answered 2 of/).waitFor();
  await page.screenshot({ path: `${OUT}/phone_exam_submit.png` });
  await page.getByRole("button", { name: "Submit exam" }).click();
  await page.waitForURL("**/dashboard/results/*");
  const resultPath = new URL(page.url()).pathname;
  await page.goto(url);
  await page.waitForURL("**/dashboard/results/*");
  ok(new URL(page.url()).pathname === resultPath, "opening a finished exam shows its result");
  await visit(page, resultPath, "phone", "_result_free");

  await visit(page, "/dashboard/assistant", "phone", "_assistant_free");
  await page.goto("/dashboard/subscription");
  await page.getByRole("button", { name: "Get Pro" }).click();
  await page.waitForTimeout(250);
  await page.screenshot({ path: `${OUT}/phone_checkout.png` });
  await page.getByRole("button", { name: "Confirm purchase" }).click();
  await page.getByText("You are on Pro").waitFor();
  await page.goto("/dashboard/mistakes");
  const card = page.locator("article").first();
  await card.locator("label").first().click();
  await card.getByRole("button", { name: "Check answer" }).click();
  await card.getByText(/^Correct$|Not quite/).first().waitFor();
  await card.getByRole("button", { name: "Explain simply" }).click();
  await card.getByText("Fallback explanation").waitFor();
  await card.screenshot({ path: `${OUT}/phone_vault_card.png` });
  await page.goto("/dashboard/assistant");
  await page.getByRole("button", { name: "Analyse my results" }).click();
  await page.getByText("Fallback report").first().waitFor();
  await page.getByRole("button", { name: "Plan my week" }).click();
  await page.getByText("Fallback report").nth(1).waitFor();
  await visit(page, "/dashboard/assistant", "phone", "_assistant_pro");
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("button", { name: "Log out" }).waitFor();
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/phone_menu.png` });
  await page.getByRole("button", { name: "Log out" }).click();
  await page.waitForURL("**/login");
  await page.goto("/dashboard");
  ok(page.url().includes("/login?next="), "dashboard is closed after logout");
  await context.close();
}

/** Time runs out while the page is open: the browser submits without a click. */
async function autoSubmit(browser: Browser) {
  const { db } = await import("@/server/db");
  const { context, page } = await open(browser, "desktop");
  await signUp(page);
  await page.goto("/dashboard/quick-run");
  await page.getByRole("button", { name: "Start exam" }).click();
  await page.waitForURL("**/exam/*");
  await db.exam.update({ where: { id: page.url().split("/").pop()! }, data: { expiresAt: new Date(Date.now() + 6000) } });
  await page.reload();
  await page.locator("label", { has: page.locator("input[value=A]") }).click();
  await page.waitForURL("**/dashboard/results/*", { timeout: 20_000 });
  await page.getByText("Automatically, when time ran out").waitFor();
  checks++;
  await context.close();
}

const PUBLIC = ["/", "/features", "/pricing", "/login", "/register", "/missing-page"];
const STUDENT = ["", "/practice", "/mock-exam", "/quick-run", "/history", "/results", "/mistakes", "/assistant", "/subscription", "/profile", "/settings"].map((p) => `/dashboard${p}`);
const ADMIN = ["", "/questions", "/subjects", "/topics", "/users", "/subscriptions", "/exams", "/results", "/settings"].map((p) => `/admin${p}`);

/** Every page renders, fits its screen and logs no errors. */
async function everyPage(browser: Browser, size: keyof typeof SIZES) {
  const guest = await open(browser, size);
  for (const p of PUBLIC) {
    if (p === "/missing-page") ok((await guest.page.goto(p))!.status() === 404, "unknown pages return 404");
    else await visit(guest.page, p, size, p === "/" ? "_home" : p);
  }
  await guest.context.close();
  const { context, page } = await open(browser, size);
  await page.goto("/login");
  await page.getByLabel("Email").fill("admin@demo.markora.test");
  await page.getByLabel("Password").fill("test-admin-1");
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForURL("**/admin");
  for (const p of [...ADMIN, ...STUDENT]) await visit(page, p, size);
  await page.goto("/admin/results");
  await visit(page, (await page.getByRole("link", { name: "View result" }).first().getAttribute("href"))!, size, "_admin_result");
  await page.goto("/admin/questions");
  await page.getByRole("button", { name: "Edit" }).first().click();
  await page.waitForTimeout(250);
  await page.screenshot({ path: `${OUT}/${size}_admin_question_edit.png` });
  await page.evaluate(() => localStorage.setItem("theme", "dark"));
  for (const p of ["/admin", "/dashboard/practice"]) await visit(page, p, size, `${p}_dark`);
  await visit(page, "/", size, "_home_dark");
  await context.close();
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const executablePath = CANDIDATES.find((p) => p && existsSync(p));
  if (!executablePath) throw new Error("Chrome or Edge was not found. Set CHROME_PATH.");
  const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(PORT)], { env: { ...process.env, DATABASE_URL: DB, OPENAI_API_KEY: "", COOKIE_INSECURE: "true" }, stdio: ["ignore", "ignore", "inherit"] });
  let browser: Browser | undefined;
  const { db } = await import("@/server/db");
  await db.rateLimit.deleteMany();
  try {
    for (let i = 0; ; i++) {
      try { await fetch(`${BASE}/api/auth/me`); break; } catch { if (i > 120) throw new Error("Server did not start."); await new Promise((r) => setTimeout(r, 250)); }
    }
    browser = await chromium.launch({ executablePath });
    const run = (name: string, job: Promise<void>) =>
      job.then(() => console.log(`done  ${name}`), (e) => { problems.push(`${name}: ${e instanceof Error ? e.message.slice(0, 700) : e}`); console.log(`FAIL  ${name}`); });
    await Promise.all([
      run("student journey", studentJourney(browser)), run("automatic submission", autoSubmit(browser)),
      run("every page, phone", everyPage(browser, "phone")), run("every page, desktop", everyPage(browser, "desktop")),
    ]);
  } finally {
    await browser?.close();
    server.kill();
    await db.$disconnect();
  }
  for (const p of new Set(problems)) console.log("  -", p);
  console.log(`${checks} checks, ${new Set(problems).size} problems.`);
  if (problems.length) process.exitCode = 1;
}
main().catch((e) => { console.error(e); process.exitCode = 1; });
