import { startExamSchema } from "@/lib/validation";
import { route } from "@/server/api";
import { startExam } from "@/server/exams";

export const POST = route({ auth: "user", limit: { name: "exam-start", max: 20, windowSeconds: 60 } }, async ({ user, body }) =>
  startExam(user.id, (await body(startExamSchema)).mode));
