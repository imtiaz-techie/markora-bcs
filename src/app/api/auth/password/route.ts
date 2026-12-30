import { passwordChangeSchema } from "@/lib/validation";
import { route } from "@/server/api";
import { changePassword } from "@/server/auth";

export const POST = route({ auth: "user", limit: { name: "password", max: 10, windowSeconds: 900 } }, async ({ user, body }) => {
  const { currentPassword, newPassword } = await body(passwordChangeSchema);
  await changePassword(user.id, currentPassword, newPassword);
  return { changed: true };
});
