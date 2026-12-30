import { questionQuerySchema } from "@/lib/validation";
import { route } from "@/server/api";
import { listPublicQuestions } from "@/server/questions";

export const GET = route({ auth: "user" }, async ({ query }) => listPublicQuestions(query(questionQuerySchema)));
