import { retrySchema } from "@/lib/validation";
import { route } from "@/server/api";
import { retryMistake } from "@/server/mistakes";

export const POST = route({ auth: "user", limit: { name: "retry", max: 60, windowSeconds: 60 } }, async ({ user, params, body }) =>
  retryMistake(user.id, params.id, (await body(retrySchema)).selectedOption));
