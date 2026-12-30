import { adminSubjectSchema } from "@/lib/validation";
import { createSubject, listSubjects } from "@/server/admin";
import { route } from "@/server/api";

export const GET = route({ auth: "admin" }, async () => listSubjects());
export const POST = route({ auth: "admin", status: 201 }, async ({ body }) => createSubject((await body(adminSubjectSchema)).name));
