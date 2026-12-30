import { cache } from "react";
import { DEFAULT_SETTINGS, settingsSchema, type PlatformSettings } from "@/lib/validation";
import { db } from "./db";

/** One row per key. A missing or invalid row falls back to its default. */
export const getSettings = cache(async (): Promise<PlatformSettings> => {
  const rows = await db.platformSetting.findMany();
  const stored = new Map(rows.map((r) => [r.key, r.value]));
  const out: Record<string, unknown> = { ...DEFAULT_SETTINGS };
  for (const [key, schema] of Object.entries(settingsSchema.shape)) {
    const parsed = schema.safeParse(stored.get(key));
    if (parsed.success) out[key] = parsed.data;
  }
  return out as PlatformSettings;
});

export async function updateSettings(next: PlatformSettings) {
  await db.$transaction(
    Object.entries(next).map(([key, value]) => db.platformSetting.upsert({ where: { key }, create: { key, value }, update: { value } })),
  );
  return next;
}
