import { route } from "@/server/api";
import { notFound } from "@/server/errors";
import { getPublicQuestion } from "@/server/questions";

export const GET = route({ auth: "user" }, async ({ params }) => {
  const question = await getPublicQuestion(params.id);
  if (!question) throw notFound("Question");
  return question;
});
