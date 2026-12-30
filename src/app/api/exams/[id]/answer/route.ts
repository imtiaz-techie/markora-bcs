import { answerSchema } from "@/lib/validation";
import { route } from "@/server/api";
import { saveAnswer } from "@/server/exams";

export const POST = route({ auth: "user", limit: { name: "exam-answer", max: 240, windowSeconds: 60 } }, async ({ user, params, body }) =>
  saveAnswer(user.id, params.id, await body(answerSchema)));
