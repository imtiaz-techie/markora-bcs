import { adminUserQuerySchema } from "@/lib/validation";
import { listUsers } from "@/server/admin";
import { route } from "@/server/api";

export const GET = route({ auth: "admin" }, async ({ query }) => listUsers(query(adminUserQuerySchema)));
