import { route } from "@/server/api";
import { getExamSession } from "@/server/exams";

export const GET = route({ auth: "user" }, async ({ user, params }) => getExamSession(user.id, params.id));
