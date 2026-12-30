import { getOverview } from "@/server/admin";
import { route } from "@/server/api";

export const GET = route({ auth: "admin" }, async () => getOverview());
