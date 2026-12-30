import { route } from "@/server/api";
import { cancelSubscription } from "@/server/subscriptions";

export const POST = route({ auth: "user" }, async ({ user }) => {
  await cancelSubscription(user.id);
  return { cancelled: true };
});
