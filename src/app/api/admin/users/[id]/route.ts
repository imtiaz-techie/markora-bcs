import { getUserDetail } from "@/server/admin";
import { route } from "@/server/api";

export const GET = route({ auth: "admin" }, async ({ params }) => getUserDetail(params.id));
