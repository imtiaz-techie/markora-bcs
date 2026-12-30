import type { Metadata } from "next";
import { Vault } from "lucide-react";
import { EmptyState, FilterTabs, LinkButton, NavyPanel, PageHeader, Pagination, ProGate, readParams } from "@/components/common";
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
  const { all, mastered, unmastered, hidden } = data.counts;
  const percent = all ? Math.round((mastered / all) * 100) : 0;
  return (
    <>
      <PageHeader title="Mistake Vault" description="Every question you got wrong or left blank, waiting for a second try." />
      {running && <ResumeBanner exam={running} />}
      {all === 0 ? (
        <EmptyState icon={Vault} title="Your vault is empty" className="py-20" action={<LinkButton href="/dashboard/practice">Practise some questions</LinkButton>}>When you miss a question in an exam or in practice, it lands here.</EmptyState>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[19rem_1fr] xl:gap-8">
          <aside className="grid gap-5 lg:sticky lg:top-22">
            <NavyPanel className="p-5 sm:p-6">
              <div className="flex items-end justify-between gap-4 lg:block">
                <p><span className="text-5xl font-bold tracking-tight tabular-nums">{percent}%</span><span className="mt-1 block text-sm text-navy-muted">of your mistakes mastered</span></p>
                <p className="text-right text-sm text-navy-muted lg:hidden">{all} in total</p>
              </div>
              <div className="mt-5 flex h-2.5 overflow-hidden rounded-full bg-navy-line" role="img" aria-label={`${mastered} mastered, ${unmastered} to master`}><span className="origin-left animate-grow-x rounded-full bg-teal" style={{ width: `${percent}%` }} /></div>
              <dl className="mt-5 grid grid-cols-3 gap-2 text-sm lg:grid-cols-1 lg:gap-0 lg:divide-y lg:divide-navy-line">
                {([["Total mistakes", all], ["To master", unmastered], ["Mastered", mastered]] as const).map(([l, n]) => <div key={l} className="lg:flex lg:justify-between lg:py-2.5"><dt className="text-navy-muted">{l}</dt><dd className="text-lg font-semibold tabular-nums lg:text-base">{n}</dd></div>)}
              </dl>
            </NavyPanel>
            <div className="grid gap-3"><h2 className="text-sm font-semibold max-lg:sr-only">Find a question</h2><FilterBar stacked params={params} taxonomy={taxonomy} search="Search your mistakes" /></div>
            <div className="text-sm leading-relaxed text-muted-foreground max-lg:hidden">
              <h2 className="font-semibold text-foreground">How mastery works</h2>
              <p className="mt-1">Answer a question correctly {data.masteryStreak} times in a row. One wrong answer, here or in an exam, starts the count again.</p>
            </div>
          </aside>
          <div className="min-w-0">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <FilterTabs label="Mastery status" path="/dashboard/mistakes" params={params} name="status" options={[{ value: "", label: "To master" }, { value: "mastered", label: "Mastered" }, { value: "all", label: "All" }]} />
              <p className="text-sm text-muted-foreground tabular-nums">{data.allowance.used} {data.allowance.used === 1 ? "retry" : "retries"} today{data.allowance.limit !== null && `, ${data.allowance.remaining} left`}</p>
            </div>
            {!data.isPro && (hidden > 0 || data.allowance.remaining === 0) && (
              <ProGate className="mb-4" title={data.allowance.remaining === 0 ? "You have used today's free retries" : `${hidden} older ${hidden === 1 ? "mistake is" : "mistakes are"} locked`}>Pro opens the whole vault with unlimited retries.</ProGate>
            )}
            {data.items.length ? (
              <><MistakeList key={JSON.stringify(filter)} items={data.items} streak={data.masteryStreak} canExplain={data.isPro} disabled={data.allowance.remaining === 0 || Boolean(running)} /><Pagination path="/dashboard/mistakes" params={params} page={data.page} pages={data.pages} total={data.total} /></>
            ) : <EmptyState icon={Vault} title="Nothing in this view">Change the filters to see your other mistakes.</EmptyState>}
          </div>
        </div>
      )}
    </>
  );
}
