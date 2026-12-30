import { route } from "@/server/api";
import { destroySession } from "@/server/auth";

export const POST = route({ auth: "public" }, async () => {
  await destroySession();
  return { loggedOut: true };
});
