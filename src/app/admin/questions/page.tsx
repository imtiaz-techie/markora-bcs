import type { Metadata } from "next";
import { FileQuestion } from "lucide-react";
import { QuestionEditor, QuestionRowActions } from "@/components/admin/question-editor";
import { DataTable } from "@/components/admin/tables";
import { EmptyState, FilterTabs, PageHeader, Pagination, readParams, Tag } from "@/components/common";
import { FilterBar } from "@/components/filter-bar";
import { TableCell, TableRow } from "@/components/ui/table";
import { adminQuestionQuerySchema } from "@/lib/validation";
import { listQuestions } from "@/server/admin";
import { requireAdmin } from "@/server/auth";
import { getTaxonomy } from "@/server/questions";

export const metadata: Metadata = { title: "Questions" };
const path = "/admin/questions";

export default async function AdminQuestionsPage({ searchParams }: PageProps<"/admin/questions">) {
  await requireAdmin();
  const params = await readParams(searchParams);
  const filter = adminQuestionQuerySchema.safeParse(params).data ?? { status: "active" as const, page: 1 };
  const [data, taxonomy] = await Promise.all([listQuestions(filter), getTaxonomy()]);
  return (
    <>
      <PageHeader title="Questions" description={`${data.total} ${data.total === 1 ? "question" : "questions"} in this view`}><QuestionEditor taxonomy={taxonomy} /></PageHeader>
      <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-3">
        <FilterTabs label="Question status" path={path} params={params} name="status" options={[{ value: "", label: "Active" }, { value: "archived", label: "Archived" }, { value: "all", label: "All" }]} />
        <div className="min-w-0 flex-1 *:mb-0 max-sm:basis-full"><FilterBar params={params} taxonomy={taxonomy} search="Search questions" /></div>
      </div>
      {data.items.length ? (
        <DataTable sortState={{ path, params }} columns={[{ label: "Question", sort: "question" }, { label: "Subject and topic", sort: "subject", className: "max-md:hidden" }, { label: "Correct answer", className: "max-lg:hidden" }, { label: "", className: "w-24" }]}>
          {data.items.map((q) => (
            <TableRow key={q.id}>
              <TableCell className="min-w-56 whitespace-normal">
                <p className="line-clamp-2 max-w-[70ch] leading-relaxed font-medium">{q.text}</p>
                <p className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground"><span className="md:hidden">{q.topic.subject.name} / {q.topic.name}</span>{q.externalId && <span>{q.externalId}</span>}{!q.isActive && <Tag tone="warn">Archived</Tag>}</p>
              </TableCell>
              <TableCell className="whitespace-normal max-md:hidden">{q.topic.subject.name}<span className="block text-xs text-muted-foreground">{q.topic.name}</span></TableCell>
              <TableCell className="max-w-72 whitespace-normal max-lg:hidden"><span className="flex items-start gap-2"><Tag tone="good">{q.correctOption}</Tag><span className="line-clamp-2 pt-0.5">{q[`option${q.correctOption}`]}</span></span></TableCell>
              <TableCell><QuestionRowActions question={q} taxonomy={taxonomy} /></TableCell>
            </TableRow>
          ))}
        </DataTable>
      ) : <EmptyState icon={FileQuestion} title="No questions here">Add one, clear the filters, or import a CSV with <code>npm run db:import</code>.</EmptyState>}
      <Pagination path={path} params={params} page={data.page} pages={data.pages} total={data.total} />
    </>
  );
}
