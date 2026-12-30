import { route } from "@/server/api";
import { getAccess, listSubscriptions } from "@/server/subscriptions";

export const GET = route({ auth: "user" }, async ({ user }) => {
  const current = await getAccess(user.id);
  return { current, history: await listSubscriptions(user.id) };
});
