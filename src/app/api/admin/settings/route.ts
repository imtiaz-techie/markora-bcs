import { settingsSchema } from "@/lib/validation";
import { route } from "@/server/api";
import { getSettings, updateSettings } from "@/server/settings";

export const GET = route({ auth: "admin" }, async () => getSettings());
/** Accepts a partial update, so each settings form saves only its own fields. */
export const PATCH = route({ auth: "admin" }, async ({ body }) => {
  const changes = await body(settingsSchema.partial());
  return updateSettings({ ...(await getSettings()), ...changes });
});
