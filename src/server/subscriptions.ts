import { cache } from "react";
import { db, type Tx } from "./db";
import { ApiError } from "./errors";
import { getSettings } from "./settings";

const DAY_MS = 86_400_000;
export type Access = { plan: "FREE" | "PRO"; isPro: boolean; startsAt: Date | null; expiresAt: Date | null };

/** The only source of truth for plan checks. Expiry is judged by date, so access ends on time without a cron job. */
export async function resolveAccess(userId: string, client: Tx = db): Promise<Access> {
  const now = new Date();
  await client.subscription.updateMany({
    where: { userId, status: "ACTIVE", expiresAt: { lte: now } }, data: { status: "EXPIRED" },
  });
  const active = await client.subscription.findFirst({
    where: { userId, status: "ACTIVE", plan: "PRO", startsAt: { lte: now }, expiresAt: { gt: now } }, orderBy: { expiresAt: "desc" },
  });
  return active
    ? { plan: "PRO", isPro: true, startsAt: active.startsAt, expiresAt: active.expiresAt }
    : { plan: "FREE", isPro: false, startsAt: null, expiresAt: null };
}
export const getAccess = cache((userId: string) => resolveAccess(userId));

/** Serialises writes per user, so two clicks cannot create two active periods. */
export const lockUser = (tx: Tx, userId: string) => tx.$queryRaw`SELECT 1 AS ok FROM "User" WHERE "id" = ${userId} FOR UPDATE`;

export async function checkout(userId: string) {
  const s = await getSettings();
  return db.$transaction(async (tx) => {
    await lockUser(tx, userId);
    const access = await resolveAccess(userId, tx);
    if (access.isPro) throw new ApiError(409, "ALREADY_PRO", "Your Pro plan is already active.");
    const startsAt = new Date();
    return tx.subscription.create({
      data: { userId, source: "CHECKOUT", amount: s.proPriceBdt, startsAt, expiresAt: new Date(startsAt.getTime() + s.proDurationDays * DAY_MS) },
    });
  });
}

/** Cancels the current period immediately. No money moved, so there is nothing to refund. */
export async function cancelSubscription(userId: string) {
  const { count } = await db.subscription.updateMany({
    where: { userId, status: "ACTIVE", expiresAt: { gt: new Date() } }, data: { status: "CANCELLED" },
  });
  if (!count) throw new ApiError(409, "NOT_PRO", "There is no active Pro plan to cancel.");
}

/** Admin grant: extends the current period, or starts a new one today. */
export async function grantPro(userId: string, days: number) {
  return db.$transaction(async (tx) => {
    await lockUser(tx, userId);
    const now = new Date();
    await resolveAccess(userId, tx);
    const current = await tx.subscription.findFirst({
      where: { userId, status: "ACTIVE", expiresAt: { gt: now } }, orderBy: { expiresAt: "desc" },
    });
    if (current) {
      return tx.subscription.update({ where: { id: current.id }, data: { expiresAt: new Date(current.expiresAt.getTime() + days * DAY_MS) } });
    }
    return tx.subscription.create({ data: { userId, source: "ADMIN", startsAt: now, expiresAt: new Date(now.getTime() + days * DAY_MS) } });
  });
}

export const listSubscriptions = (userId: string) =>
  db.subscription.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 50 });
