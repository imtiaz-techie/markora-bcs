import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { requireUser } from "@/server/auth";
import { getAccess } from "@/server/subscriptions";

export const metadata: Metadata = { title: "Dashboard", robots: { index: false } };

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const { plan } = await getAccess(user.id);
  return <AppShell area="student" user={{ fullName: user.fullName, email: user.email, role: user.role }} plan={plan}>{children}</AppShell>;
}
