import { z } from "zod";
import { route } from "@/server/api";
import { listResults } from "@/server/results";

const schema = z.object({ page: z.coerce.number().int().min(1).max(10_000).catch(1) });
export const GET = route({ auth: "user" }, async ({ user, query }) => listResults(user.id, query(schema).page));
