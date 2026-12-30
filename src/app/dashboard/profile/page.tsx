import type { Metadata } from "next";
import { LinkButton, PageHeader, Panel, Tag } from "@/components/common";
import { ProfileForm } from "@/components/account-forms";
import { formatDate } from "@/lib/dates";
import { requireUser } from "@/server/auth";
import { getAccess } from "@/server/subscriptions";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await requireUser();
  const access = await getAccess(user.id);
  return (
    <>
      <PageHeader title="Profile" />
      <div className="grid items-start gap-4 lg:grid-cols-[1.5fr_1fr]">
        <Panel title="Your details"><ProfileForm fullName={user.fullName} targetBatch={user.targetBatch} /></Panel>
        <Panel title="Account">
          <dl className="grid gap-4">
            <div><dt className="text-sm text-muted-foreground">Email</dt><dd className="break-all">{user.email}</dd></div>
            <div><dt className="text-sm text-muted-foreground">Joined</dt><dd>{formatDate(user.createdAt)}</dd></div>
            <div><dt className="text-sm text-muted-foreground">Plan</dt><dd className="mt-1 flex flex-wrap items-center gap-2"><Tag tone={access.isPro ? "primary" : "neutral"}>{access.isPro ? "Pro" : "Free"}</Tag>{access.expiresAt && <span>until {formatDate(access.expiresAt)}</span>}</dd></div>
          </dl>
          <LinkButton href="/dashboard/subscription" variant="outline" size="sm" className="mt-5">Manage plan</LinkButton>
        </Panel>
      </div>
    </>
  );
}
