/**
 * Runs the HTTP tests against a production build and a real PostgreSQL database.
 * Needs `npm run build` and a database (npm run db:local). Uses TEST_DATABASE_URL, never DATABASE_URL.
 */
import "dotenv/config";
import { execFileSync, spawn, type ChildProcess } from "node:child_process";
import http from "node:http";
import { Client } from "pg";

const DB = process.env.TEST_DATABASE_URL ?? "postgresql://postgres:postgres@localhost:5544/markora_test";
if (!new URL(DB).pathname.endsWith("_test")) throw new Error("TEST_DATABASE_URL must name a database that ends in _test.");
const PORT = 3100;
const AI_PORT = 3101;
const STUB_PORT = 3102;
const DEMO = { DEMO_FREE_PASSWORD: "test-free-1", DEMO_PRO_PASSWORD: "test-pro-1", DEMO_ADMIN_PASSWORD: "test-admin-1" };
const env = { ...process.env, ...DEMO, DATABASE_URL: DB, DIRECT_URL: DB, OPENAI_API_KEY: "", DATABASE_POOL_MAX: "10" };
const node = process.execPath;
const servers: ChildProcess[] = [];

/** Stands in for OpenAI: answers English requests, fails on Bangla, hangs on weakness reports. */
const stub = http.createServer((req, res) => {
  let body = "";
  req.on("data", (c) => (body += c));
  req.on("end", () => {
    if (body.includes("weakness_report")) return; // never answers, so the timeout must fire
    if (body.includes("Bangla (Bengali script)")) { res.writeHead(500).end("{}"); return; }
    const text = JSON.stringify({ correctAnswer: "stub answer", why: "stub why", simply: "stub simple", example: "stub example" });
    res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({
      id: "resp_stub", object: "response", status: "completed", model: "stub",
      output: [{ type: "message", id: "m", role: "assistant", status: "completed", content: [{ type: "output_text", text, annotations: [] }] }],
    }));
  });
});

function serve(port: number, extra: Record<string, string> = {}) {
  const child = spawn(node, ["node_modules/next/dist/bin/next", "start", "-p", String(port)], { env: { ...env, ...extra }, stdio: ["ignore", "ignore", "inherit"] });
  servers.push(child);
}
async function ready(port: number) {
  for (let i = 0; i < 120; i++) {
    try { if ((await fetch(`http://localhost:${port}/api/auth/me`)).status === 401) return; } catch { /* not listening yet */ }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Server on port ${port} did not start.`);
}

async function main() {
  execFileSync(node, ["node_modules/prisma/build/index.js", "migrate", "deploy"], { env, stdio: "ignore" });
  const pg = new Client({ connectionString: DB });
  await pg.connect();
  await pg.query('TRUNCATE "User", "Question", "Subject", "Topic", "PlatformSetting", "RateLimit" CASCADE');
  await pg.end();
  execFileSync(node, ["node_modules/tsx/dist/cli.mjs", "prisma/seed.ts"], { env, stdio: "ignore" });
  await new Promise<void>((r) => stub.listen(STUB_PORT, r));
  serve(PORT);
  serve(AI_PORT, { OPENAI_API_KEY: "sk-stub", OPENAI_BASE_URL: `http://localhost:${STUB_PORT}/v1`, OPENAI_TIMEOUT_MS: "1500" });
  await Promise.all([ready(PORT), ready(AI_PORT)]);
  const args = ["node_modules/vitest/vitest.mjs", "run", "--project", "integration", ...process.argv.slice(2)];
  const code = await new Promise<number>((r) => spawn(node, args, { env: { ...env, TEST_BASE_URL: `http://localhost:${PORT}`, TEST_AI_BASE_URL: `http://localhost:${AI_PORT}` }, stdio: "inherit" }).on("exit", (c) => r(c ?? 1)));
  process.exitCode = code;
}

main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => { servers.forEach((s) => s.kill()); stub.closeAllConnections(); stub.close(); });
