import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LinkButton } from "@/components/common";
import { ResultView } from "@/components/result-view";
import { requireUser } from "@/server/auth";
import { ApiError } from "@/server/errors";
import { getResult } from "@/server/results";

export const metadata: Metadata = { title: "Exam result" };

export default async function ResultPage({ params }: PageProps<"/dashboard/results/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const r = await getResult(user.id, id).catch((e) => { if (e instanceof ApiError && e.status === 404) notFound(); throw e; });
  return (
    <>
      <ResultView r={r} canExplain={r.isPro} />
      <div className="mt-6 flex flex-wrap gap-3"><LinkButton href="/dashboard/mistakes">Retry your mistakes</LinkButton><LinkButton href="/dashboard/history" variant="outline">Exam History</LinkButton></div>
    </>
  );
}
