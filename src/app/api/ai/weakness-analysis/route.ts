import { weaknessSchema } from "@/lib/validation";
import { generateReport } from "@/server/ai";
import { route } from "@/server/api";

export const maxDuration = 30;
/** `kind` chooses between the weakness report and the study strategy; both read the same performance data. */
export const POST = route({ auth: "user", limit: { name: "ai", max: 30, windowSeconds: 3600 } }, async ({ user, body }) => {
  const { kind, language } = await body(weaknessSchema);
  return generateReport(user.id, kind, language ?? user.preferredLanguage);
});
