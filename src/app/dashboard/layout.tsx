import type { Metadata } from "next";
import { cookies } from "next/headers";
import { AppShell } from "@/components/shell/app-shell";
import { SIDEBAR_COOKIE } from "@/lib/constants";
import { formatDate } from "@/lib/dates";
import { requireUser } from "@/server/auth";
import { getStudentNotices } from "@/server/notices";
import { getSettings } from "@/server/settings";
import { getAccess } from "@/server/subscriptions";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const access = await getAccess(user.id);
  const [notices, settings, jar] = await Promise.all([getStudentNotices(user.id), getSettings(), cookies()]);
  const planNote = access.isPro ? `Active until ${formatDate(access.expiresAt!)}` : `${settings.freeDailyPracticeLimit} practice questions a day, ${settings.freeMonthlyMockLimit} Full Mock a month`;
  return (
    <AppShell area="student" user={{ fullName: user.fullName, email: user.email, role: user.role }} plan={access.plan} planNote={planNote} notices={notices} startCollapsed={jar.get(SIDEBAR_COOKIE)?.value === "collapsed"}>{children}</AppShell>
  );
}
