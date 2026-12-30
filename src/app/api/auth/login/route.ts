import { loginSchema } from "@/lib/validation";
import { route } from "@/server/api";
import { createSession, verifyLogin } from "@/server/auth";
import { clearRateLimit, rateLimit } from "@/server/rate-limit";

export const POST = route({ auth: "public", limit: { name: "login-ip", max: 50, windowSeconds: 900 } }, async ({ body }) => {
  const { email, password } = await body(loginSchema);
  // The per-account limit stops guessing one password from many addresses.
  await rateLimit(`login:${email}`, 10, 900);
  const user = await verifyLogin(email, password);
  await clearRateLimit(`login:${email}`); // only failed attempts should add up
  await createSession(user.id);
  return { user };
});
