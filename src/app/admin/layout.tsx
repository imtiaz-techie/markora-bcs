import type { Metadata } from "next";
import { cookies } from "next/headers";
import { AppShell } from "@/components/shell/app-shell";
import { SIDEBAR_COOKIE } from "@/lib/constants";
import { requireAdmin } from "@/server/auth";
import { getAdminNotices } from "@/server/notices";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin · MARKORA BCS" }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const [notices, jar] = await Promise.all([getAdminNotices(), cookies()]);
  return <AppShell area="admin" user={{ fullName: user.fullName, email: user.email, role: user.role }} notices={notices} startCollapsed={jar.get(SIDEBAR_COOKIE)?.value === "collapsed"}>{children}</AppShell>;
}
