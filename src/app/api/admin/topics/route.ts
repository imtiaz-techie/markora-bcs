import { z } from "zod";
import { adminTopicSchema } from "@/lib/validation";
import { createTopic, listTopics } from "@/server/admin";
import { route } from "@/server/api";

export const GET = route({ auth: "admin" }, async ({ query }) => listTopics(query(z.object({ subjectId: z.string().max(64).optional() })).subjectId || undefined));
export const POST = route({ auth: "admin", status: 201 }, async ({ body }) => {
  const { subjectId, name } = await body(adminTopicSchema);
  return createTopic(subjectId, name);
});
