import type { Metadata } from "next";
import { ListChecks, Sparkles, Vault } from "lucide-react";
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
    <ResultView r={r} canExplain={r.isPro} actions={
      <>
        <LinkButton href="#review"><ListChecks aria-hidden="true" />Review answers</LinkButton>
        <LinkButton href="/dashboard/mistakes" variant="outline"><Vault aria-hidden="true" />Open Mistake Vault</LinkButton>
        <LinkButton href="/dashboard/assistant" variant="outline"><Sparkles aria-hidden="true" />Get AI analysis</LinkButton>
        <LinkButton href="/dashboard" variant="ghost">Return to dashboard</LinkButton>
      </>
    } />
  );
}
