import { adminSubscriptionSchema } from "@/lib/validation";
import { route } from "@/server/api";
import { db } from "@/server/db";
import { notFound } from "@/server/errors";
import { cancelSubscription, grantPro, resolveAccess } from "@/server/subscriptions";

export const POST = route({ auth: "admin" }, async ({ params, body }) => {
  const input = await body(adminSubscriptionSchema);
  if (!(await db.user.findUnique({ where: { id: params.id }, select: { id: true } }))) throw notFound("User");
  if (input.action === "grant") await grantPro(params.id, input.days);
  else await cancelSubscription(params.id);
  return resolveAccess(params.id);
});
