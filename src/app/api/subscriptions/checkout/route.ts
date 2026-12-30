import { checkoutSchema } from "@/lib/validation";
import { route } from "@/server/api";
import { checkout } from "@/server/subscriptions";

/** Simulated purchase. No payment details are accepted or stored. */
export const POST = route({ auth: "user", status: 201, limit: { name: "checkout", max: 10, windowSeconds: 3600 } }, async ({ user, body }) => {
  await body(checkoutSchema);
  return checkout(user.id);
});
