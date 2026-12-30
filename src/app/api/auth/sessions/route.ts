import { route } from "@/server/api";
import { signOutOthers } from "@/server/auth";

/** Signs out every device except this one. */
export const DELETE = route({ auth: "user" }, async ({ user }) => ({ signedOut: await signOutOthers(user.id) }));
