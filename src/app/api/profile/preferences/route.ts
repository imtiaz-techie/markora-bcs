import { preferencesSchema } from "@/lib/validation";
import { route } from "@/server/api";
import { safeUserSelect } from "@/server/auth";
import { db } from "@/server/db";

export const PATCH = route({ auth: "user" }, async ({ user, body }) => ({
  user: await db.user.update({ where: { id: user.id }, data: await body(preferencesSchema), select: safeUserSelect }),
}));
