/** Imports questions, stores default settings and creates the three demo accounts. Safe to re-run. */
import "dotenv/config";
import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { DEFAULT_SETTINGS } from "@/lib/validation";
import { db } from "@/server/db";
import { runImport } from "../scripts/import-questions";

const DEMO = [
  { key: "FREE", email: "free@demo.markora.test", fullName: "Demo Free User", role: "USER" },
  { key: "PRO", email: "pro@demo.markora.test", fullName: "Demo Pro User", role: "USER" },
  { key: "ADMIN", email: "admin@demo.markora.test", fullName: "Demo Admin", role: "ADMIN" },
] as const;

async function main() {
  await runImport([]);
  for (const [key, value] of Object.entries(DEFAULT_SETTINGS)) {
    await db.platformSetting.upsert({ where: { key }, create: { key, value }, update: {} });
  }
  for (const d of DEMO) {
    const fromEnv = process.env[`DEMO_${d.key}_PASSWORD`];
    const existing = await db.user.findUnique({ where: { email: d.email }, select: { id: true } });
    const password = fromEnv || randomBytes(9).toString("base64url") + "7a";
    const passwordHash = await bcrypt.hash(password, 12);
    // Without an env password an existing account keeps its current one.
    const user = await db.user.upsert({
      where: { email: d.email }, create: { email: d.email, fullName: d.fullName, role: d.role, targetBatch: "50th", passwordHash },
      update: { role: d.role, ...(fromEnv && { passwordHash }) },
    });
    const shown = fromEnv ? `password from DEMO_${d.key}_PASSWORD` : existing ? "password unchanged" : `password ${password} (shown once)`;
    console.log(`${d.key.padEnd(5)} ${d.email}  ${shown}`);
    if (d.key === "PRO" && !(await db.subscription.findFirst({ where: { userId: user.id, status: "ACTIVE", expiresAt: { gt: new Date() } } }))) {
      const startsAt = new Date();
      await db.subscription.create({ data: { userId: user.id, source: "SEED", startsAt, expiresAt: new Date(startsAt.getTime() + 365 * 86_400_000) } });
    }
  }
}

main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => db.$disconnect());
