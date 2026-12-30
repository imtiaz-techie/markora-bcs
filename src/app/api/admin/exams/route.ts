import { adminExamQuerySchema } from "@/lib/validation";
import { listExams } from "@/server/admin";
import { route } from "@/server/api";

export const GET = route({ auth: "admin" }, async ({ query }) => listExams(query(adminExamQuerySchema)));
