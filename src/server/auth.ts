import "server-only";
import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { SESSION_COOKIE } from "@/lib/constants";
import { db } from "./db";
import { ApiError } from "./errors";

const SESSION_DAYS = 14;
const BCRYPT_ROUNDS = 12;
// Compared against when the email is unknown, so response time does not reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync(randomBytes(16).toString("hex"), BCRYPT_ROUNDS);

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
export const hashPassword = (password: string) => bcrypt.hash(password, BCRYPT_ROUNDS);

/** Every field that may leave the server. passwordHash is deliberately absent. */
export const safeUserSelect = {
  id: true, fullName: true, email: true, targetBatch: true, role: true, preferredLanguage: true, createdAt: true,
} as const;

export const getCurrentUser = cache(async () => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const session = await db.session.findUnique({ where: { tokenHash: hashToken(token) }, select: { expiresAt: true, user: { select: safeUserSelect } } });
  return session && session.expiresAt > new Date() ? session.user : null;
});
export type SafeUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

/** For pages. Layouts do not re-run on every navigation, so each page calls this itself. */
export async function requireUser(): Promise<SafeUser> {
  return (await getCurrentUser()) ?? redirect("/login");
}
export async function requireAdmin(): Promise<SafeUser> {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/dashboard");
  return user;
}

export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 86_400_000);
  await db.session.deleteMany({ where: { userId, expiresAt: { lte: new Date() } } });
  await db.session.create({ data: { userId, tokenHash: hashToken(token), expiresAt } });
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true, sameSite: "lax", path: "/", expires: expiresAt,
    // COOKIE_INSECURE exists only so a production build can be tested over plain http on localhost.
    secure: process.env.NODE_ENV === "production" && process.env.COOKIE_INSECURE !== "true",
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  jar.delete(SESSION_COOKIE);
}

export async function register(input: { fullName: string; email: string; password: string; targetBatch: string }) {
  const { password, ...rest } = input;
  const passwordHash = await hashPassword(password);
  if (await db.user.findUnique({ where: { email: rest.email }, select: { id: true } })) throw emailTaken();
  // Role is never read from input: every sign-up is a USER.
  return db.user.create({ data: { ...rest, passwordHash }, select: safeUserSelect });
}
export const emailTaken = () => new ApiError(409, "EMAIL_TAKEN", "An account with this email already exists.", { email: "Already registered" });

export async function verifyLogin(email: string, password: string): Promise<SafeUser> {
  const user = await db.user.findUnique({ where: { email }, select: { ...safeUserSelect, passwordHash: true } });
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) throw new ApiError(401, "INVALID_CREDENTIALS", "Email or password is incorrect.");
  const { passwordHash: _omit, ...safe } = user;
  void _omit;
  return safe;
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string) {
  const user = await db.user.findUniqueOrThrow({ where: { id: userId }, select: { passwordHash: true } });
  if (!(await bcrypt.compare(currentPassword, user.passwordHash))) {
    throw new ApiError(400, "WRONG_PASSWORD", "Current password is incorrect.", { currentPassword: "Incorrect password" });
  }
  const passwordHash = await hashPassword(newPassword);
  await db.user.update({ where: { id: userId }, data: { passwordHash } });
  await signOutOthers(userId);
}

export async function signOutOthers(userId: string) {
  const token = (await cookies()).get(SESSION_COOKIE)?.value ?? "";
  const { count } = await db.session.deleteMany({ where: { userId, NOT: { tokenHash: hashToken(token) } } });
  return count;
}
