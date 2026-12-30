import type { Metadata } from "next";
import { Trophy } from "lucide-react";
import { ExamTable } from "@/components/admin/tables";
import { EmptyState, PageHeader, Pagination, readParams } from "@/components/common";
import { FilterBar } from "@/components/filter-bar";
import { MODE_LABEL } from "@/lib/types";
import { adminExamQuerySchema } from "@/lib/validation";
import { listExams } from "@/server/admin";
import { requireAdmin } from "@/server/auth";

export const metadata: Metadata = { title: "Results" };

export default async function AdminResultsPage({ searchParams }: PageProps<"/admin/results">) {
  await requireAdmin();
  const params = await readParams(searchParams);
  const filter = adminExamQuerySchema.safeParse(params).data ?? { mode: "all" as const, page: 1 };
  const data = await listExams({ ...filter, status: "SUBMITTED" });
  return (
    <>
      <PageHeader title="Results" description={`${data.total} submitted ${data.total === 1 ? "exam" : "exams"}. Scores are calculated by the server and cannot be edited.`} />
      <FilterBar params={params} search="Search candidate" choices={[{ name: "mode", label: "Exam type", options: [{ value: "", label: "Both types" }, { value: "FULL_MOCK", label: MODE_LABEL.FULL_MOCK }, { value: "QUICK_COMMUTE", label: MODE_LABEL.QUICK_COMMUTE }] }]} />
      {data.items.length ? <ExamTable rows={data.items} sortState={{ path: "/admin/results", params }} /> : <EmptyState icon={Trophy} title="No results yet" />}
      <Pagination path="/admin/results" params={params} page={data.page} pages={data.pages} total={data.total} />
    </>
  );
}
