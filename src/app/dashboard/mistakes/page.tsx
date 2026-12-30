import type { Metadata } from "next";
import { Vault } from "lucide-react";
import { EmptyState, LinkButton, PageHeader, Pagination, ProGate, readParams, Stat } from "@/components/common";
import { FilterBar } from "@/components/filter-bar";
import { MistakeList } from "@/components/mistake-list";
import { ResumeBanner } from "@/components/resume-banner";
import { mistakeQuerySchema } from "@/lib/validation";
import { requireUser } from "@/server/auth";
import { closeExpiredExams, getRunningExam } from "@/server/exams";
import { listMistakes } from "@/server/mistakes";
import { getTaxonomy } from "@/server/questions";

export const metadata: Metadata = { title: "Mistake Vault" };

export default async function MistakesPage({ searchParams }: PageProps<"/dashboard/mistakes">) {
  const user = await requireUser();
  const params = await readParams(searchParams);
  const filter = mistakeQuerySchema.safeParse(params).data ?? { status: "unmastered" as const, page: 1 };
  await closeExpiredExams(user.id);
  const [data, taxonomy, running] = await Promise.all([listMistakes(user.id, filter), getTaxonomy(), getRunningExam(user.id)]);
  return (
    <>
      <PageHeader title="Mistake Vault" description={`Questions you got wrong or left blank. Answer one correctly ${data.masteryStreak} times in a row to master it.`} />
      {running && <ResumeBanner exam={running} />}
      <dl className="mb-5 grid grid-cols-3 gap-3"><Stat label="To master" value={data.counts.unmastered} /><Stat label="Mastered" value={data.counts.mastered} /><Stat label="Retries today" value={data.allowance.used} note={data.allowance.limit === null ? undefined : `${data.allowance.remaining} left`} /></dl>
      {!data.isPro && (data.counts.hidden > 0 || data.allowance.remaining === 0) && (
        <div className="mb-5"><ProGate title={data.allowance.remaining === 0 ? "You have used today's free retries" : `${data.counts.hidden} older ${data.counts.hidden === 1 ? "mistake is" : "mistakes are"} locked`}>Pro opens the whole vault with unlimited retries.</ProGate></div>
      )}
      <FilterBar params={params} taxonomy={taxonomy} search="Search your mistakes" choices={[{ name: "status", label: "Status", options: [{ value: "", label: "Not mastered" }, { value: "mastered", label: "Mastered" }, { value: "all", label: "All" }] }]} />
      {data.items.length ? (
        <><MistakeList key={JSON.stringify(filter)} items={data.items} streak={data.masteryStreak} canExplain={data.isPro} disabled={data.allowance.remaining === 0 || Boolean(running)} /><Pagination path="/dashboard/mistakes" params={params} page={data.page} pages={data.pages} /></>
      ) : data.counts.all === 0 ? (
        <EmptyState icon={Vault} title="Your vault is empty" action={<LinkButton href="/dashboard/practice">Practise some questions</LinkButton>}>When you miss a question in an exam or in practice, it lands here.</EmptyState>
      ) : <EmptyState icon={Vault} title="Nothing in this view">Change the filters to see your other mistakes.</EmptyState>}
    </>
  );
}
