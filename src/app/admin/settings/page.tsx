import type { Metadata } from "next";
import { SettingsForms } from "@/components/admin/settings-form";
import { PageHeader } from "@/components/common";
import { requireAdmin } from "@/server/auth";
import { getSettings } from "@/server/settings";

export const metadata: Metadata = { title: "Configuration" };

export default async function AdminSettingsPage() {
  await requireAdmin();
  return <><PageHeader title="Configuration" description="Rules the server applies to every account. Each section saves on its own." /><SettingsForms settings={await getSettings()} /></>;
}
