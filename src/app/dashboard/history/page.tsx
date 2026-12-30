import type { Metadata } from "next";
import { History } from "lucide-react";
import { EmptyState, LinkButton, PageHeader, Pagination, Panel, readParams } from "@/components/common";
import { ResultList } from "@/components/result-list";
import { ResumeBanner } from "@/components/resume-banner";
import { requireUser } from "@/server/auth";
import { getRunningExam } from "@/server/exams";
import { listResults } from "@/server/results";

export const metadata: Metadata = { title: "Exam History" };

export default async function HistoryPage({ searchParams }: PageProps<"/dashboard/history">) {
  const user = await requireUser();
  const params = await readParams(searchParams);
  const data = await listResults(user.id, Math.min(10_000, Math.max(1, Math.floor(Number(params.page)) || 1)));
  const running = await getRunningExam(user.id);
  return (
    <>
      <PageHeader title="Exam History" description="Every exam you have submitted, newest first." />
      {running && <ResumeBanner exam={running} />}
      {data.items.length ? <><Panel><ResultList items={data.items} /></Panel><Pagination path="/dashboard/history" params={params} page={data.page} pages={data.pages} /></>
        : <EmptyState icon={History} title="No exams here yet" action={<LinkButton href="/dashboard/mock-exam">Go to Full Mock Exam</LinkButton>}>Your submitted exams will be listed here.</EmptyState>}
    </>
  );
}
