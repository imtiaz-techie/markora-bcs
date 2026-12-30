import { route } from "@/server/api";
import { submitExam } from "@/server/exams";

/** Takes no body on purpose: the score comes from saved answers, never from the client. */
export const POST = route({ auth: "user" }, async ({ user, params }) => submitExam(user.id, params.id));
