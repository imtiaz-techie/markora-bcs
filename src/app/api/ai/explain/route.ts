import { explainSchema } from "@/lib/validation";
import { explainQuestion } from "@/server/ai";
import { route } from "@/server/api";

export const maxDuration = 30;
export const POST = route({ auth: "user", limit: { name: "ai", max: 30, windowSeconds: 3600 } }, async ({ user, body }) => {
  const { questionId, language } = await body(explainSchema);
  return explainQuestion(user.id, questionId, language ?? user.preferredLanguage);
});
