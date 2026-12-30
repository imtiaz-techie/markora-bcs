import { cache } from "react";
import { DEFAULT_SETTINGS, settingsSchema, type PlatformSettings } from "@/lib/validation";
import { db, type Tx } from "./db";

/**
 * One row per key. A missing or invalid row falls back to its default.
 * Inside a transaction, pass the transaction: taking a second connection there can exhaust the pool and deadlock.
 */
export async function loadSettings(client: Tx): Promise<PlatformSettings> {
  const rows = await client.platformSetting.findMany();
  const stored = new Map(rows.map((r) => [r.key, r.value]));
  const out: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const [key, schema] of Object.entries(settingsSchema.shape)) {
    const parsed = schema.safeParse(stored.get(key));
    if (parsed.success) out[key] = parsed.data;
  }
  return out as PlatformSettings;
}
export const getSettings = cache(() => loadSettings(db));

export async function updateSettings(next: PlatformSettings) {
  await db.$transaction(
    Object.entries(next).map(([key, value]) => db.platformSetting.upsert({ where: { key }, create: { key, value }, update: { value } })),
  );
  return next;
}
