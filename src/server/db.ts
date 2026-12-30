import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createClient() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not set. Copy .env.example to .env first.");
  return new PrismaClient({
    adapter: new PrismaPg({ connectionString, max: Number(process.env.DATABASE_POOL_MAX) || 10 }),
    // Hosted databases such as Neon sleep when idle. Prisma's default 2 second wait is too short for them to wake up.
    transactionOptions: { maxWait: 15_000, timeout: 20_000 },
  });
}

/** Created on first use, so `next build` does not need a database. */
export const db = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = (globalForPrisma.prisma ??= createClient());
    const value = Reflect.get(client, prop);
    return typeof value === "function" ? value.bind(client) : value;
  },
});
export type Tx = Parameters<Parameters<PrismaClient["$transaction"]>[0]>[0];
