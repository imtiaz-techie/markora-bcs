import type { Metadata } from "next";
import { CalendarRange, Info, Languages, ScanSearch, Sparkles } from "lucide-react";
import { AiReports } from "@/components/ai-reports";
import { EmptyState, LinkButton, NavyPanel } from "@/components/common";
import { ExplainThread } from "@/components/explain-thread";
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
  if (!isPro) {
    const parts = [
      { icon: ScanSearch, title: "Weakness analysis", body: "Ranks the topics that cost you marks, with your own numbers as evidence." },
      { icon: CalendarRange, title: "Study strategy", body: "Turns those topics into a task for each of the next seven days." },
      { icon: Languages, title: "Explain simply", body: "Takes a question you missed and explains it plainly, in Bangla or English." },
    ];
    return (
      <>
        <NavyPanel className="sm:p-10 lg:p-14">
          <Sparkles className="size-8 text-violet" aria-hidden="true" />
          <h1 className="mt-5 max-w-[18ch] text-3xl leading-tight font-bold sm:text-4xl">AI Study Assistant</h1>
          <p className="mt-3 max-w-[50ch] text-lg leading-relaxed text-navy-muted">It reads your results, finds the weak spots and plans the week. The study assistant is part of Pro.</p>
          <LinkButton href="/dashboard/subscription" size="lg" className="mt-8">See Pro</LinkButton>
        </NavyPanel>
        <ul className="mt-10 grid gap-8 md:grid-cols-3">{parts.map((p) => <li key={p.title} className="border-t-2 border-foreground pt-5"><p.icon className="size-6 text-primary" aria-hidden="true" /><h2 className="mt-4 text-lg font-semibold">{p.title}</h2><p className="mt-1.5 leading-relaxed text-muted-foreground">{p.body}</p></li>)}</ul>
      </>
    );
  }
  const [reports, mistakes, exams] = await Promise.all([getLatestReports(user.id), listMistakes(user.id, { status: "unmastered", page: 1 }), db.result.count({ where: { exam: { userId: user.id } } })]);
  const topics = mistakes.items.slice(0, 6).map((m) => ({ id: m.question.id, text: m.question.text, subject: m.question.subject }));
  return (
    <>
      <NavyPanel className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-4 sm:p-8">
        <span className="grid size-13 shrink-0 place-items-center rounded-full border border-violet/50 bg-navy-raised text-violet"><Sparkles className="size-6" aria-hidden="true" /></span>
        <div className="min-w-56 flex-1"><h1 className="text-2xl font-bold sm:text-[1.75rem]">AI Study Assistant</h1><p className="mt-1 text-navy-muted">{exams ? `Working from ${exams} ${exams === 1 ? "exam" : "exams"} and ${mistakes.counts.unmastered} open ${mistakes.counts.unmastered === 1 ? "mistake" : "mistakes"}.` : "Waiting for your first exam."}</p></div>
        <p className="flex items-center gap-2 text-sm"><span aria-hidden="true" className={`size-2.5 rounded-full ${isAiConfigured() ? "bg-teal" : "bg-review"}`} />{isAiConfigured() ? "AI model connected" : "Fallback mode"}</p>
      </NavyPanel>
      {!isAiConfigured() && <p className="mb-6 flex items-start gap-3 rounded-xl bg-review-soft p-4 text-review-ink"><Info className="mt-0.5 size-5 shrink-0" aria-hidden="true" />No AI model is connected right now. Reports below use fixed rules on your real results, and are labelled as fallback.</p>}
      <div className={topics.length ? "grid items-start gap-6 xl:grid-cols-[1fr_25rem]" : ""}>
        {exams ? <AiReports initial={reports} language={user.preferredLanguage} /> : <EmptyState icon={Sparkles} title="Finish an exam first" action={<LinkButton href="/dashboard/quick-run">Start a Quick Commute Run</LinkButton>}>The assistant needs at least one result to work with.</EmptyState>}
        {topics.length > 0 && <ExplainThread topics={topics} language={user.preferredLanguage} />}
      </div>
    </>
  );
}
