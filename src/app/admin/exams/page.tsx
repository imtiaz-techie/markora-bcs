import type { Metadata } from "next";
import { ClipboardList } from "lucide-react";
import { ExamTable } from "@/components/admin/tables";
import { EmptyState, LinkButton, PageHeader, Pagination, readParams } from "@/components/common";
import { FilterBar } from "@/components/filter-bar";
import { MODE_LABEL } from "@/lib/types";
import { adminExamQuerySchema } from "@/lib/validation";
import { listExams } from "@/server/admin";
import { requireAdmin } from "@/server/auth";

export const metadata: Metadata = { title: "Examinations" };

export default async function AdminExamsPage({ searchParams }: PageProps<"/admin/exams">) {
  await requireAdmin();
  const params = await readParams(searchParams);
  const data = await listExams(adminExamQuerySchema.safeParse(params).data ?? { status: "all", mode: "all", page: 1 });
  return (
    <>
      <PageHeader title="Examinations" description="Every session, running or finished."><LinkButton href="/admin/settings" variant="outline">Exam rules</LinkButton></PageHeader>
      <FilterBar params={params} search="Search candidate" choices={[
        { name: "status", label: "Status", options: [{ value: "", label: "Any status" }, { value: "IN_PROGRESS", label: "Running" }, { value: "SUBMITTED", label: "Submitted" }] },
        { name: "mode", label: "Exam type", options: [{ value: "", label: "Both types" }, { value: "FULL_MOCK", label: MODE_LABEL.FULL_MOCK }, { value: "QUICK_COMMUTE", label: MODE_LABEL.QUICK_COMMUTE }] },
      ]} />
      {data.items.length ? <ExamTable rows={data.items} sortState={{ path: "/admin/exams", params }} /> : <EmptyState icon={ClipboardList} title="No exams match" />}
      <Pagination path="/admin/exams" params={params} page={data.page} pages={data.pages} total={data.total} />
    </>
  );
}
