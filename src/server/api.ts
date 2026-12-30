import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import type { z } from "zod";
import { getCurrentUser, type SafeUser } from "./auth";
import { ApiError } from "./errors";
import { rateLimit } from "./rate-limit";

type Auth = "public" | "user" | "admin";
type Ctx<A extends Auth> = {
  req: NextRequest;
  params: Record<string, string>;
  user: A extends "public" ? SafeUser | null : SafeUser;
  body: <S extends z.ZodType>(schema: S) => Promise<z.infer<S>>;
  query: <S extends z.ZodType>(schema: S) => z.infer<S>;
};
type Options<A extends Auth> = { auth: A; status?: number; limit?: { name: string; max: number; windowSeconds: number } };

export const clientIp = (req: NextRequest) => req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";

/** Lax cookies already block most cross-site posts; the Origin check covers the rest. */
function assertSameOrigin(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (!origin) {
    if (req.headers.get("sec-fetch-site") === "cross-site") throw new ApiError(403, "BAD_ORIGIN", "Cross-site request blocked.");
    return;
  }
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  let originHost = "";
  try { originHost = new URL(origin).host; } catch { /* "null" and malformed origins stay empty and are rejected */ }
  if (originHost !== host) throw new ApiError(403, "BAD_ORIGIN", "Cross-site request blocked.");
}

function parse<S extends z.ZodType>(schema: S, value: unknown): z.infer<S> {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  const fields: Record<string, string> = {};
  for (const issue of result.error.issues) fields[issue.path.join(".") || "form"] ??= issue.message;
  throw new ApiError(422, "VALIDATION_ERROR", Object.values(fields)[0] ?? "Check the form and try again.", fields);
}

const errorResponse = (e: ApiError) =>
  NextResponse.json({ error: { code: e.code, message: e.message, ...(e.fields && { fields: e.fields }) } }, { status: e.status });

/**
 * Wraps every route handler: origin check, session, role, rate limit, validation and one error format.
 * Success is `{ data }`; failure is `{ error: { code, message, fields? } }`.
 */
export function route<A extends Auth>(options: Options<A>, handler: (ctx: Ctx<A>) => Promise<unknown>) {
  return async (req: NextRequest, context: { params: Promise<Record<string, string>> }) => {
    try {
      if (req.method !== "GET") assertSameOrigin(req);
      const user = await getCurrentUser();
      if (options.auth !== "public" && !user) throw new ApiError(401, "UNAUTHENTICATED", "Log in to continue.");
      if (options.auth === "admin" && user?.role !== "ADMIN") throw new ApiError(403, "FORBIDDEN", "Administrator access is required.");
      if (options.limit) {
        const { name, max, windowSeconds } = options.limit;
        await rateLimit(`${name}:${user?.id ?? clientIp(req)}`, max, windowSeconds);
      }
      const data = await handler({
        req,
        params: await context.params,
        user: user as Ctx<A>["user"],
        body: async (schema) => {
          let json: unknown;
          try { json = await req.json(); } catch { throw new ApiError(400, "BAD_JSON", "The request body is not valid JSON."); }
          return parse(schema, json);
        },
        query: (schema) => parse(schema, Object.fromEntries(req.nextUrl.searchParams)),
      });
      return NextResponse.json({ data: data ?? null }, { status: options.status ?? 200, headers: { "Cache-Control": "no-store" } });
    } catch (e) {
      if (e instanceof ApiError) return errorResponse(e);
      const code = (e as { code?: string })?.code;
      if (code === "P2002") return errorResponse(new ApiError(409, "DUPLICATE", "That already exists."));
      if (code === "P2025") return errorResponse(new ApiError(404, "NOT_FOUND", "That item was not found."));
      if (code === "P2003") return errorResponse(new ApiError(409, "IN_USE", "That item is still used elsewhere."));
      console.error(`[api] ${req.method} ${req.nextUrl.pathname}`, e);
      return errorResponse(new ApiError(500, "INTERNAL", "Something went wrong. Try again."));
    }
  };
}
