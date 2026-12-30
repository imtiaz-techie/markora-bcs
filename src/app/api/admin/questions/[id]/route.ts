import { adminQuestionSchema } from "@/lib/validation";
import { deleteQuestion, updateQuestion } from "@/server/admin";
import { route } from "@/server/api";

export const PUT = route({ auth: "admin" }, async ({ params, body }) => updateQuestion(params.id, await body(adminQuestionSchema)));
export const DELETE = route({ auth: "admin" }, async ({ params }) => deleteQuestion(params.id));
