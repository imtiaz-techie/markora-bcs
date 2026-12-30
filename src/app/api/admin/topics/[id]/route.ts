import { adminTopicSchema } from "@/lib/validation";
import { deleteTopic, updateTopic } from "@/server/admin";
import { route } from "@/server/api";

export const PUT = route({ auth: "admin" }, async ({ params, body }) => {
  const { subjectId, name } = await body(adminTopicSchema);
  return updateTopic(params.id, subjectId, name);
});
export const DELETE = route({ auth: "admin" }, async ({ params }) => { await deleteTopic(params.id); return { outcome: "deleted" }; });
