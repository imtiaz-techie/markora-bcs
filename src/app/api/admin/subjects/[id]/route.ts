import { adminSubjectSchema } from "@/lib/validation";
import { deleteSubject, renameSubject } from "@/server/admin";
import { route } from "@/server/api";

export const PUT = route({ auth: "admin" }, async ({ params, body }) => renameSubject(params.id, (await body(adminSubjectSchema)).name));
export const DELETE = route({ auth: "admin" }, async ({ params }) => { await deleteSubject(params.id); return { outcome: "deleted" }; });
