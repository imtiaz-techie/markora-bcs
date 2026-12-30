import { registerSchema } from "@/lib/validation";
import { route } from "@/server/api";
import { createSession, register } from "@/server/auth";

export const POST = route({ auth: "public", status: 201, limit: { name: "register", max: 20, windowSeconds: 3600 } }, async ({ body }) => {
  const user = await register(await body(registerSchema));
  await createSession(user.id);
  return { user };
});
