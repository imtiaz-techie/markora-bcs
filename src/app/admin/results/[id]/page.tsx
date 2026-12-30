import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ResultView } from "@/components/result-view";
import { requireAdmin } from "@/server/auth";
import { ApiError } from "@/server/errors";
import { getResult } from "@/server/results";

export const metadata: Metadata = { title: "Result" };

export default async function AdminResultPage({ params }: PageProps<"/admin/results/[id]">) {
  const admin = await requireAdmin();
  const { id } = await params;
  const r = await getResult(admin.id, id, { asAdmin: true }).catch((e) => { if (e instanceof ApiError && e.status === 404) notFound(); throw e; });
  return (
    <>
      <p className="mb-4">Candidate: <Link className="font-medium text-primary hover:underline" href={`/admin/users/${r.user.id}`}>{r.user.fullName}</Link> <span className="text-muted-foreground">({r.user.email})</span></p>
      <ResultView r={r} />
    </>
  );
}
