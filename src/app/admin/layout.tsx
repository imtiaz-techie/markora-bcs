import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { requireAdmin } from "@/server/auth";

export const metadata: Metadata = { title: { default: "Admin", template: "%s · Admin · MARKORA BCS" }, robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  return <AppShell area="admin" user={{ fullName: user.fullName, email: user.email, role: user.role }}>{children}</AppShell>;
}
