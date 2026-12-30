import { route } from "@/server/api";
import { getAccess } from "@/server/subscriptions";

export const GET = route({ auth: "user" }, async ({ user }) => ({ user, subscription: await getAccess(user.id) }));
