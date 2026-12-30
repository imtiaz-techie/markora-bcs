import { formatDate, formatDateTime } from "@/lib/dates";
import { MODE_LABEL } from "@/lib/types";
import { db } from "./db";
import { getExamAllowance, getRunningExam } from "./exams";
import { getSettings } from "./settings";
import { getAccess } from "./subscriptions";

export type Notice = { id: string; title: string; body: string; href: string; tone: "warn" | "info" };
const WEEK_MS = 7 * 86_400_000;

/** Worked out from current data on every load, so a notice disappears as soon as it stops being true. */
export async function getStudentNotices(userId: string): Promise<Notice[]> {
  const access = await getAccess(userId);
  const [running, unmastered, mock] = await Promise.all([
    getRunningExam(userId), db.mistakeVault.count({ where: { userId, masteredAt: null } }), getExamAllowance(userId, "FULL_MOCK", access.isPro),
  ]);
  const out: Notice[] = [];
  if (running) out.push({ id: "running", tone: "warn", title: `${MODE_LABEL[running.mode]} is running`, body: `It closes at ${formatDateTime(running.expiresAt)}.`, href: `/exam/${running.id}` });
  if (access.expiresAt && access.expiresAt.getTime() - Date.now() < WEEK_MS) out.push({ id: "expiry", tone: "warn", title: "Pro ends soon", body: `Your plan runs until ${formatDate(access.expiresAt)}.`, href: "/dashboard/subscription" });
  if (unmastered) out.push({ id: "vault", tone: "info", title: `${unmastered} ${unmastered === 1 ? "mistake" : "mistakes"} to master`, body: "Retry them in your Mistake Vault.", href: "/dashboard/mistakes" });
  if (!running && mock.limit !== null && mock.remaining) out.push({ id: "mock", tone: "info", title: "Your free Full Mock is ready", body: `${mock.remaining} of ${mock.limit} left this month.`, href: "/dashboard/mock-exam" });
  return out;
}

export async function getAdminNotices(): Promise<Notice[]> {
  const now = new Date();
  const [settings, bank, running, ending] = await Promise.all([
    getSettings(), db.question.count({ where: { isActive: true } }), db.exam.count({ where: { status: "IN_PROGRESS", expiresAt: { gt: now } } }),
    db.subscription.count({ where: { status: "ACTIVE", expiresAt: { gt: now, lt: new Date(now.getTime() + WEEK_MS) } } }),
  ]);
  const out: Notice[] = [];
  if (bank < settings.fullMockQuestionCount) out.push({ id: "bank", tone: "warn", title: "Question bank is smaller than a Full Mock", body: `${bank} active questions, ${settings.fullMockQuestionCount} configured. Mocks use each question once.`, href: "/admin/questions" });
  if (running) out.push({ id: "running", tone: "info", title: `${running} ${running === 1 ? "exam" : "exams"} running now`, body: "Open the live sessions.", href: "/admin/exams?status=IN_PROGRESS" });
  if (ending) out.push({ id: "ending", tone: "info", title: `${ending} Pro ${ending === 1 ? "plan ends" : "plans end"} this week`, body: "Review or extend them.", href: "/admin/subscriptions?plan=PRO" });
  return out;
}
