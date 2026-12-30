import type { Metadata } from "next";
import { Sparkles } from "lucide-react";
import { AiReports } from "@/components/ai-reports";
import { EmptyState, LinkButton, PageHeader, Panel, ProGate } from "@/components/common";
import { ExplainButton } from "@/components/explain-button";
import { getLatestReports, isAiConfigured } from "@/server/ai";
import { requireUser } from "@/server/auth";
import { closeExpiredExams } from "@/server/exams";
import { listMistakes } from "@/server/mistakes";
import { getAccess } from "@/server/subscriptions";
import { db } from "@/server/db";

export const metadata: Metadata = { title: "AI Study Assistant" };

export default async function AssistantPage() {
  const user = await requireUser();
  await closeExpiredExams(user.id);
  const { isPro } = await getAccess(user.id);
  const header = <PageHeader title="AI Study Assistant" description="Reads your exam results, finds the weak spots and plans the next week." />;
  if (!isPro) {
    return (
      <>{header}<ProGate title="The study assistant is part of Pro">Get a weakness report, a seven-day plan and simple explanations in Bangla or English.</ProGate></>
    );
  }
  const [reports, mistakes, exams] = await Promise.all([getLatestReports(user.id), listMistakes(user.id, { status: "unmastered", page: 1 }), db.result.count({ where: { exam: { userId: user.id } } })]);
  return (
    <>
      {header}
      {!isAiConfigured() && <p className="mb-5 rounded-lg bg-review-soft p-3 text-review-ink">No AI model is connected right now. Reports below use fixed rules on your real results, and are labelled as fallback.</p>}
      <div className="grid gap-4">
        {exams ? <AiReports initial={reports} language={user.preferredLanguage} /> : <EmptyState icon={Sparkles} title="Finish an exam first" action={<LinkButton href="/dashboard/quick-run">Start a Quick Commute Run</LinkButton>}>The assistant needs at least one result to work with.</EmptyState>}
        {mistakes.items.length > 0 && (
          <Panel title="Explain simply" description="Your latest unmastered mistakes" action={<LinkButton href="/dashboard/mistakes" variant="ghost" size="sm">Open vault</LinkButton>}>
            <ul className="divide-y">{mistakes.items.slice(0, 5).map((m) => <li key={m.id} className="space-y-3 py-4 first:pt-0 last:pb-0"><p className="font-medium">{m.question.text}</p><ExplainButton questionId={m.question.id} /></li>)}</ul>
          </Panel>
        )}
      </div>
    </>
  );
}
