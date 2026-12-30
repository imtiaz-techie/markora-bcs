import { adminQuestionQuerySchema, adminQuestionSchema } from "@/lib/validation";
import { createQuestion, listQuestions } from "@/server/admin";
import { route } from "@/server/api";

export const GET = route({ auth: "admin" }, async ({ query }) => listQuestions(query(adminQuestionQuerySchema)));
export const POST = route({ auth: "admin", status: 201 }, async ({ body }) => createQuestion(await body(adminQuestionSchema)));
