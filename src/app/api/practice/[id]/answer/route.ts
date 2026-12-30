import { retrySchema } from "@/lib/validation";
import { route } from "@/server/api";
import { answerPractice } from "@/server/practice";

export const POST = route({ auth: "user", limit: { name: "practice", max: 60, windowSeconds: 60 } }, async ({ user, params, body }) =>
  answerPractice(user.id, params.id, (await body(retrySchema)).selectedOption));
