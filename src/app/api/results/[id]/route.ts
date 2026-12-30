import { route } from "@/server/api";
import { getResult } from "@/server/results";

export const GET = route({ auth: "user" }, async ({ user, params }) => getResult(user.id, params.id));
