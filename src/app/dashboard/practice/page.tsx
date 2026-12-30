import type { Metadata } from "next";
import { SearchX } from "lucide-react";
import { EmptyState, Meter, PageHeader, Pagination, ProGate, readParams } from "@/components/common";
import { FilterBar } from "@/components/filter-bar";
import { PracticeList } from "@/components/practice-list";
import { ResumeBanner } from "@/components/resume-banner";
import { SubjectRail } from "@/components/subject-rail";
import { questionQuerySchema } from "@/lib/validation";
import { requireUser } from "@/server/auth";
import { closeExpiredExams, getRunningExam } from "@/server/exams";
import { getPracticeAllowance } from "@/server/practice";
import { getTaxonomy, listPublicQuestions } from "@/server/questions";
import { getAccess } from "@/server/subscriptions";

export const metadata: Metadata = { title: "Practice MCQs" };

export default async function PracticePage({ searchParams }: PageProps<"/dashboard/practice">) {
  const user = await requireUser();
  const params = await readParams(searchParams);
  const filter = questionQuerySchema.safeParse(params).data ?? { page: 1 };
  await closeExpiredExams(user.id);
  const { isPro } = await getAccess(user.id);
  const [data, taxonomy, allowance, running] = await Promise.all([listPublicQuestions(filter), getTaxonomy(), getPracticeAllowance(user.id, isPro), getRunningExam(user.id)]);
  return (
    <>
      <PageHeader title="Practice MCQs" description="No clock and no negative marks. Wrong answers go to your Mistake Vault.">
        {allowance.limit === null ? <p className="text-sm text-muted-foreground"><span className="font-semibold text-foreground tabular-nums">{allowance.used}</span> done today</p>
          : <div className="w-52"><p className="mb-1.5 text-sm text-muted-foreground"><span className="font-semibold text-foreground tabular-nums">{allowance.remaining} of {allowance.limit}</span> left today</p><Meter value={(allowance.remaining! / Math.max(1, allowance.limit)) * 100} tone={allowance.remaining === 0 ? "warn" : "violet"} track="bg-border" /></div>}
      </PageHeader>
      {running && <ResumeBanner exam={running} />}
      <div className="grid items-start gap-8 lg:grid-cols-[15rem_1fr] xl:gap-12">
        <SubjectRail taxonomy={taxonomy} path="/dashboard/practice" params={params} />
        <div className="min-w-0 max-w-3xl">
          <div className="lg:hidden"><FilterBar params={params} taxonomy={taxonomy} search="Search questions" /></div>
          <div className="max-lg:hidden"><FilterBar params={params} search="Search questions" /></div>
          {allowance.remaining === 0 && <ProGate className="mb-5" title="That is all for today">Your free practice resets at midnight. Pro has no daily limit.</ProGate>}
          {data.items.length ? (
            <><p className="mb-3 text-sm text-muted-foreground">{data.total} {data.total === 1 ? "question" : "questions"}</p><PracticeList key={JSON.stringify(filter)} questions={data.items} disabled={allowance.remaining === 0 || Boolean(running)} /><Pagination path="/dashboard/practice" params={params} page={data.page} pages={data.pages} /></>
          ) : <EmptyState icon={SearchX} title="No questions match">Try another word, or clear the filters.</EmptyState>}
        </div>
      </div>
    </>
  );
}
