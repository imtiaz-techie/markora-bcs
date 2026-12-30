import { mistakeQuerySchema } from "@/lib/validation";
import { route } from "@/server/api";
import { listMistakes } from "@/server/mistakes";

export const GET = route({ auth: "user" }, async ({ user, query }) => listMistakes(user.id, query(mistakeQuerySchema)));
