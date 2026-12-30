import type { Metadata } from "next";
import { SearchX } from "lucide-react";
import { EmptyState, PageHeader, Pagination, ProGate, readParams, Tag } from "@/components/common";
import { FilterBar } from "@/components/filter-bar";
import { PracticeList } from "@/components/practice-list";
import { ResumeBanner } from "@/components/resume-banner";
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
        <Tag tone={allowance.remaining === 0 ? "warn" : "neutral"}>{allowance.limit === null ? `${allowance.used} done today` : `${allowance.remaining} of ${allowance.limit} left today`}</Tag>
      </PageHeader>
      {running && <ResumeBanner exam={running} />}
      <FilterBar params={params} taxonomy={taxonomy} search="Search questions" />
      {allowance.remaining === 0 && <div className="mb-5"><ProGate title="That is all for today">Your free practice resets at midnight. Pro has no daily limit.</ProGate></div>}
      {data.items.length ? (
        <><PracticeList key={JSON.stringify(filter)} questions={data.items} disabled={allowance.remaining === 0 || Boolean(running)} /><Pagination path="/dashboard/practice" params={params} page={data.page} pages={data.pages} /></>
      ) : <EmptyState icon={SearchX} title="No questions match">Try another word, or clear the filters.</EmptyState>}
    </>
  );
}
